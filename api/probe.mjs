export default async function handler(_req, res) {
  res.setHeader("content-type", "application/json");
  const raw = process.env.POSTGRES_URL || process.env.DATABASE_URL || "";
  let shape = null;
  try {
    const u = new URL(raw);
    shape = { host: u.hostname, port: u.port, db: u.pathname, params: [...u.searchParams.keys()], userLen: u.username.length };
  } catch (e) {
    shape = { parseError: String(e.message), len: raw.length };
  }
  try {
    const mod = await import("../server/index.mjs");
    await mod.ready;
    res.end(JSON.stringify({ ok: true, shape, users: mod.db?.users?.length ?? 0 }));
  } catch (error) {
    res.end(JSON.stringify({ ok: false, shape, message: String(error?.message) }));
  }
}
