/**
 * First Fly International — API + realtime server
 * ------------------------------------------------
 * Express REST API, scrypt password hashing, HMAC session tokens, and a
 * WebSocket channel that fans every mutation out to all connected devices.
 *
 * Run:  node server/index.mjs        (PORT env, default 4000)
 * The Vite dev server proxies /api and /ws to this process, so browsers
 * only ever talk to one origin.
 */
import express from "express";
import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { randomBytes, scryptSync, timingSafeEqual, createHmac, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dir = dirname(fileURLToPath(import.meta.url));
const ON_SERVERLESS = Boolean(process.env.VERCEL);
const DB_PATH = process.env.DB_PATH || (ON_SERVERLESS ? "/tmp/firstfly-db.json" : join(__dir, "data", "db.json"));
const PORT = Number(process.env.PORT || 4000);
const TOKEN_TTL = 1000 * 60 * 60 * 24 * 14; // 14 days
const STATE_KEYS = new Set([
  "roster", "threads", "docs", "notes", "invoices", "appts", "automations",
  "activities", "agency", "archived", "meta",
]);
const WRITE_ROLES = new Set(["admin", "agent"]);

/* ------------------------------------------------------------------ store */
mkdirSync(dirname(DB_PATH), { recursive: true });

const seed = () => {
  const base = JSON.parse(readFileSync(join(__dir, "seed.json"), "utf8"));
  return {
    users: [],
    state: {
      roster: base.clients,
      threads: base.threads,
      docs: {},
      notes: {},
      invoices: base.invoices,
      appts: [],
      automations: base.automations,
      activities: base.activities,
      agency: base.agency,
      archived: [],
      meta: { countries: base.countries, version: 1 },
    },
    audit: [],
    meta: { secret: randomBytes(32).toString("hex"), version: 1 },
  };
};

const PG_URL = process.env.POSTGRES_URL || process.env.DATABASE_URL || "";
const usePostgres = Boolean(PG_URL);

let pgPool = null;
if (usePostgres) {
  const parsed = new URL(PG_URL);
  parsed.searchParams.delete("sslmode");
  parsed.searchParams.delete("sslrootcert");
  parsed.searchParams.delete("sslaccept");
  const cleaned = parsed.toString();
  pgPool = new pg.Pool({
    connectionString: cleaned,
    ssl: /localhost|127\.0\.0\.1/.test(cleaned) ? undefined : { rejectUnauthorized: false },
    max: 4,
  });
  console.log("postgres target", parsed.hostname, parsed.pathname, parsed.searchParams.toString());
  await pgPool.query(
    "create table if not exists firstfly_store (id text primary key, data jsonb not null, updated_at timestamptz not null default now())",
  );
}

let db = seed();

/** Loads the stored document once; the serverless handler awaits this. */
async function initStore() {
  if (usePostgres) {
    try {
      const { rows } = await pgPool.query("select data from firstfly_store where id = 'main'");
      if (rows[0]?.data) db = rows[0].data;
    } catch (err) {
      console.error("postgres load failed, seeding:", err.message);
    }
  } else {
    try {
      if (existsSync(DB_PATH)) db = JSON.parse(readFileSync(DB_PATH, "utf8"));
    } catch (err) {
      console.error("db unreadable, reseeding:", err.message);
    }
  }
  if (!db.meta?.secret) db.meta = { ...(db.meta || {}), secret: randomBytes(32).toString("hex") };
  return db;
}
const ready = initStore();
let SECRET = process.env.SESSION_SECRET || randomBytes(32).toString("hex");
ready.then(() => { SECRET = process.env.SESSION_SECRET || db.meta.secret; });

let saveTimer = null;
let pendingWrite = Promise.resolve();

function persist() {
  const snapshot = JSON.stringify(db);
  if (usePostgres) {
    pendingWrite = pendingWrite
      .then(() =>
        pgPool.query(
          "insert into firstfly_store (id, data, updated_at) values ('main', $1::jsonb, now()) " +
            "on conflict (id) do update set data = $1::jsonb, updated_at = now()",
          [snapshot],
        ),
      )
      .catch((err) => console.error("postgres save failed:", err.message));
    return pendingWrite;
  }
  const tmp = `${DB_PATH}.${process.pid}.tmp`;
  writeFileSync(tmp, snapshot);
  renameSync(tmp, DB_PATH);
  return Promise.resolve();
}

function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    persist();
  }, 40);
}
function saveNow() {
  return persist();
}
ready.then(() => saveNow());

/* -------------------------------------------------------------- passwords */
const hashPassword = (pw) => {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
};
const verifyPassword = (pw, stored) => {
  try {
    const [salt, hash] = String(stored).split(":");
    const cand = scryptSync(pw, salt, 64);
    const known = Buffer.from(hash, "hex");
    return cand.length === known.length && timingSafeEqual(cand, known);
  } catch {
    return false;
  }
};

/* ----------------------------------------------------------------- tokens */
const b64 = (buf) => Buffer.from(buf).toString("base64url");
function makeToken(user) {
  const payload = b64(JSON.stringify({ sub: user.id, role: user.role, iat: Date.now(), exp: Date.now() + TOKEN_TTL }));
  const sig = createHmac("sha256", SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function readToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expect = createHmac("sha256", SECRET).update(payload).digest("base64url");
  if (sig.length !== expect.length) return null;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
  let data;
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!data?.sub || !data?.exp || data.exp < Date.now()) return null;
  return data;
}

/* ------------------------------------------------------------- middleware */
const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role,
  color: u.color, createdAt: u.createdAt, lastSeen: u.lastSeen,
});

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  const data = readToken(token);
  if (!data) return res.status(401).json({ error: "Session expired — please sign in again." });
  const user = db.users.find((u) => u.id === data.sub);
  if (!user) return res.status(401).json({ error: "Account no longer exists." });
  if (user.disabled) return res.status(403).json({ error: "This account has been disabled." });
  user.lastSeen = Date.now();
  save();
  req.user = user;
  req.token = token;
  next();
}

function requireWrite(req, res, next) {
  if (!WRITE_ROLES.has(req.user.role)) {
    return res.status(403).json({ error: "Your role is read-only." });
  }
  next();
}

function audit(user, action, detail) {
  db.audit.unshift({ id: randomUUID(), at: Date.now(), actor: user?.name || "system", role: user?.role || "-", action, detail });
  if (db.audit.length > 400) db.audit.length = 400;
  save();
}

const app = express();
app.use(express.json({ limit: "8mb" }));
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

const server = createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

/* ------------------------------------------------------------------ auth */
app.get("/api/health", (_req, res) =>
  res.json({ ok: true, uptime: process.uptime(), users: db.users.length, clients: db.state.roster?.length ?? 0, sockets: wss.clients.size }),
);

app.get("/api/auth/status", (_req, res) =>
  res.json({ needsSetup: db.users.length === 0 }),
);

app.post("/api/auth/register", (req, res) => {
  const { name, email, password, invite } = req.body || {};
  const clean = String(email || "").trim().toLowerCase();
  if (!name || String(name).trim().length < 2) return res.status(400).json({ error: "Please enter your full name." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) return res.status(400).json({ error: "That email address doesn't look right." });
  if (!password || String(password).length < 6) return res.status(400).json({ error: "Use a password of at least 6 characters." });
  if (db.users.some((u) => u.email === clean)) return res.status(409).json({ error: "An account with that email already exists." });

  const first = db.users.length === 0;
  const role = first ? "admin" : invite === "FIRSTFLY-AGENT" ? "agent" : "agent";
  const palette = ["#DCE8FF", "#FDEBCB", "#EFE8FB", "#DDF3E7", "#FFE3E3", "#E2F4F8", "#F3E8FF"];
  const user = {
    id: randomUUID(),
    name: String(name).trim(),
    email: clean,
    role,
    passwordHash: hashPassword(String(password)),
    color: palette[db.users.length % palette.length],
    createdAt: Date.now(),
    lastSeen: Date.now(),
  };
  db.users.push(user);
  audit(user, "auth.register", `${user.email} joined as ${role}`);
  saveNow();
  res.status(201).json({ token: makeToken(user), user: publicUser(user) });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  const clean = String(email || "").trim().toLowerCase();
  const user = db.users.find((u) => u.email === clean);
  if (!user || !verifyPassword(String(password || ""), user.passwordHash)) {
    return res.status(401).json({ error: "Wrong email or password." });
  }
  if (user.disabled) return res.status(403).json({ error: "This account has been disabled." });
  user.lastSeen = Date.now();
  audit(user, "auth.login", user.email);
  saveNow();
  res.json({ token: makeToken(user), user: publicUser(user) });
});

app.get("/api/auth/me", auth, (req, res) => res.json({ user: publicUser(req.user) }));

app.post("/api/auth/logout", auth, (req, res) => {
  audit(req.user, "auth.logout", req.user.email);
  save();
  res.json({ ok: true });
});

/* ------------------------------------------------------------- bootstrap */
app.get("/api/bootstrap", auth, (req, res) => {
  res.json({
    user: publicUser(req.user),
    state: db.state,
    users: req.user.role === "admin" ? db.users.map(publicUser) : db.users.map(publicUser),
    audit: req.user.role === "admin" ? db.audit.slice(0, 120) : [],
    serverTime: Date.now(),
  });
});

/* ------------------------------------------------------------ live state */
app.patch("/api/state/:key", auth, requireWrite, (req, res) => {
  const { key } = req.params;
  if (!STATE_KEYS.has(key)) return res.status(404).json({ error: "Unknown collection." });
  const { value } = req.body || {};
  if (value === undefined) return res.status(400).json({ error: "Missing value." });
  if (JSON.stringify(value).length > 4_000_000) return res.status(413).json({ error: "Payload too large." });

  const before = db.state[key];
  db.state[key] = value;
  db.state.meta = { ...(db.state.meta || {}), version: (db.state.meta?.version || 1) + 1, updatedAt: Date.now(), updatedBy: req.user.name };
  audit(req.user, `state.${key}`, summarize(key, before, value));
  save();
  broadcast({ type: "patch", key, value, meta: db.state.meta, by: req.user.name, at: Date.now() }, req.headers["x-client-id"]);
  res.json({ ok: true, meta: db.state.meta });
});

function summarize(key, before, after) {
  const len = (v) => (Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v).length : 1);
  return `${key}: ${len(before)} → ${len(after)}`;
}

/* ----------------------------------------------------------------- admin */
app.get("/api/admin/users", auth, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admins only." });
  res.json({ users: db.users.map(publicUser) });
});

app.patch("/api/admin/users/:id", auth, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admins only." });
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: "User not found." });
  const { role, disabled } = req.body || {};
  if (role && !["admin", "agent", "viewer"].includes(role)) return res.status(400).json({ error: "Unknown role." });
  if (target.id === req.user.id && role && role !== "admin") {
    return res.status(400).json({ error: "You can't demote your own account." });
  }
  const admins = db.users.filter((u) => u.role === "admin" && !u.disabled).length;
  if (target.role === "admin" && (role !== "admin" || disabled) && admins <= 1) {
    return res.status(400).json({ error: "Keep at least one active admin." });
  }
  if (role) target.role = role;
  if (typeof disabled === "boolean") target.disabled = disabled;
  audit(req.user, "admin.updateUser", `${target.email} → ${target.role}${target.disabled ? " (disabled)" : ""}`);
  saveNow();
  broadcast({ type: "users", users: db.users.map(publicUser) });
  res.json({ user: publicUser(target) });
});

app.delete("/api/admin/users/:id", auth, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admins only." });
  if (req.params.id === req.user.id) return res.status(400).json({ error: "You can't delete your own account." });
  const i = db.users.findIndex((u) => u.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: "User not found." });
  const [gone] = db.users.splice(i, 1);
  audit(req.user, "admin.deleteUser", gone.email);
  saveNow();
  broadcast({ type: "users", users: db.users.map(publicUser) });
  res.json({ ok: true });
});

app.get("/api/admin/audit", auth, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admins only." });
  res.json({ audit: db.audit.slice(0, 200) });
});

app.post("/api/admin/reset", auth, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admins only." });
  const keepUsers = db.users;
  const fresh = seed();
  fresh.users = keepUsers;
  fresh.meta.secret = SECRET;
  db = fresh;
  audit(req.user, "admin.reset", "sample data restored");
  saveNow();
  broadcast({ type: "reload", reason: "reset" });
  res.json({ ok: true });
});

/* ------------------------------------------- realtime notifications feed */
app.post("/api/ping", auth, (req, res) => {
  broadcast({ type: "notice", text: `${req.user.name} is online`, from: req.user.name, at: Date.now() });
  res.json({ ok: true });
});

/* ------------------------------------------------------------- websocket */
function broadcast(payload, exceptClientId) {
  const msg = JSON.stringify(payload);
  for (const ws of wss.clients) {
    if (ws.readyState !== 1) continue;
    if (exceptClientId && ws.clientId === exceptClientId) continue;
    if (!ws.authed) continue;
    ws.send(msg);
  }
}

function presence() {
  const names = [...wss.clients].filter((w) => w.authed).map((w) => w.userName);
  broadcast({ type: "presence", names, count: names.length, at: Date.now() });
}

wss.on("connection", (ws, req) => {
  const url = new URL(req.url, "http://localhost");
  const token = url.searchParams.get("token");
  ws.clientId = url.searchParams.get("client") || randomUUID();
  const data = readToken(token);
  const user = data && db.users.find((u) => u.id === data.sub);
  if (!user || user.disabled) {
    ws.send(JSON.stringify({ type: "error", error: "unauthorized" }));
    ws.close();
    return;
  }
  ws.authed = true;
  ws.userName = user.name;
  ws.send(JSON.stringify({ type: "hello", you: publicUser(user), at: Date.now(), version: db.state.meta?.version ?? 1 }));
  presence();

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (msg.type === "ping") ws.send(JSON.stringify({ type: "pong", at: Date.now() }));
    if (msg.type === "typing" && typeof msg.text === "string") {
      broadcast({ type: "typing", by: ws.userName, client: ws.clientId, text: msg.text.slice(0, 40), at: Date.now() }, ws.clientId);
    }
    if (msg.type === "notice" && typeof msg.text === "string") {
      broadcast({ type: "notice", text: msg.text.slice(0, 120), from: ws.userName, at: Date.now() });
    }
  });

  ws.on("close", () => presence());
  ws.on("error", () => {});
});

/* ------------------------------------------------------- static (prod) */
const dist = join(__dir, "..", "dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api|\/ws).*/, (_req, res) => res.sendFile(join(dist, "index.html")));
}

app.use((err, _req, res, _next) => {
  console.error("api error:", err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

if (!ON_SERVERLESS) {
  ready.then(() =>
    server.listen(PORT, "0.0.0.0", () =>
      console.log(`✓ First Fly API on http://0.0.0.0:${PORT}  (users: ${db.users.length}, clients: ${db.state.roster?.length ?? 0})`),
    ),
  );
}

export { app, saveNow, db, ready };

process.on("SIGTERM", () => { saveNow(); process.exit(0); });
process.on("SIGINT", () => { saveNow(); process.exit(0); });
