/**
 * live.ts — client for the First Fly API.
 *
 * One shared store, backed by the Node/SQLite-free JSON server in /server.
 * Every `useLive` key is:
 *   • hydrated from GET /api/bootstrap,
 *   • written optimistically to local state, then PATCHed to the server,
 *   • kept in sync across tabs, devices and users over WebSocket.
 *
 * If the network drops, writes are queued and replayed on reconnect.
 */
import { useCallback, useEffect, useReducer, useRef, useState } from "react";

export type Role = "admin" | "agent" | "viewer";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  color: string;
  createdAt: number;
  lastSeen: number;
}

export interface AuditEntry {
  id: string;
  at: number;
  actor: string;
  role: string;
  action: string;
  detail: string;
}

/* ------------------------------------------------------------------ store */
type Listener = () => void;
const store: Record<string, unknown> = {};
const listeners = new Map<string, Set<Listener>>();

function emit(key: string) {
  const set = listeners.get(key);
  if (set) for (const fn of set) fn();
}

function write(key: string, value: unknown) {
  store[key] = value;
  emit(key);
}

export function getState<T>(key: string, fallback: T): T {
  return (store[key] as T) ?? fallback;
}

/* ---------------------------------------------------------------- errors */
type ErrorHandler = (message: string, kind?: "error" | "info") => void;
let onError: ErrorHandler = () => {};
export function setErrorHandler(fn: ErrorHandler) {
  onError = fn;
}

/* --------------------------------------------------------------- session */
const TOKEN_KEY = "firstfly:token";
const CLIENT_ID = Math.random().toString(36).slice(2, 10);

export const auth = {
  user: null as SessionUser | null,
  ready: false,
  connecting: false,
  online: true,
  presence: [] as string[],
  lastSaved: 0,
  needsSetup: false,
};

const authListeners = new Set<Listener>();
const emitAuth = () => {
  for (const fn of authListeners) fn();
};

export function useAuth() {
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    authListeners.add(force);
    return () => {
      authListeners.delete(force);
    };
  }, []);
  return auth;
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode */
  }
}

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers || {}),
      },
    });
  } catch {
    auth.online = false;
    emitAuth();
    throw new ApiError("You appear to be offline. Changes will sync when you reconnect.", 0);
  }
  if (!auth.online) {
    auth.online = true;
    emitAuth();
  }
  let body: unknown = null;
  const text = await res.text();
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!res.ok) {
    const msg = (body as { error?: string })?.error || `Request failed (${res.status})`;
    if (res.status === 401) {
      setToken(null);
      auth.user = null;
      auth.ready = true;
      emitAuth();
    }
    throw new ApiError(msg, res.status);
  }
  return body as T;
}

/* ------------------------------------------------------------------- api */
export const api = {
  health: () => request<{ ok: boolean; users: number; clients: number; uptime: number; sockets: number }>("/api/health"),
  status: () => request<{ needsSetup: boolean }>("/api/auth/status"),
  login: (email: string, password: string) =>
    request<{ token: string; user: SessionUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, password: string, invite?: string) =>
    request<{ token: string; user: SessionUser }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password, invite }),
    }),
  bootstrap: () =>
    request<{
      user: SessionUser;
      state: Record<string, unknown>;
      users: SessionUser[];
      audit: AuditEntry[];
      serverTime: number;
    }>("/api/bootstrap"),
  adminUsers: () => request<{ users: SessionUser[] }>("/api/admin/users"),
  adminUpdate: (id: string, patch: { role?: Role; disabled?: boolean }) =>
    request<{ user: SessionUser }>(`/api/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
  adminDelete: (id: string) => request<{ ok: boolean }>(`/api/admin/users/${id}`, { method: "DELETE" }),
  adminAudit: () => request<{ audit: AuditEntry[] }>("/api/admin/audit"),
  adminReset: () => request<{ ok: boolean }>("/api/admin/reset", { method: "POST" }),
};

export const adminUsers = {
  list: [] as SessionUser[],
  audit: [] as AuditEntry[],
};
const adminListeners = new Set<Listener>();
const emitAdmin = () => {
  for (const fn of adminListeners) fn();
};
export function useAdminData() {
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    adminListeners.add(force);
    return () => {
      adminListeners.delete(force);
    };
  }, []);
  return adminUsers;
}

/* --------------------------------------------------------------- patches */
type PatchJob = { key: string; value: unknown; revert: unknown; tries: number };
const queue: PatchJob[] = [];
let flushing = false;

async function flush() {
  if (flushing || !auth.user) return;
  flushing = true;
  while (queue.length) {
    const job = queue[0];
    try {
      await request(`/api/state/${job.key}`, {
        method: "PATCH",
        headers: { "x-client-id": CLIENT_ID },
        body: JSON.stringify({ value: job.value }),
      });
      queue.shift();
      auth.lastSaved = Date.now();
      emitAuth();
    } catch (err) {
      job.tries += 1;
      if (job.tries >= 3) {
        queue.shift();
        // roll back to the last known-good value
        if (job.revert !== undefined) write(job.key, job.revert);
        onError((err as Error).message || "Could not save that change.", "error");
      } else {
        await new Promise((r) => setTimeout(r, 600 * job.tries));
      }
    }
  }
  flushing = false;
}

/** Read + write a server-backed collection. Same shape as usePersist. */
export function useLive<T>(key: string, fallback: T) {
  const [, force] = useReducer((x) => x + 1, 0);
  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;

  useEffect(() => {
    let set = listeners.get(key);
    if (!set) {
      set = new Set();
      listeners.set(key, set);
    }
    set.add(force);
    return () => {
      set!.delete(force);
    };
  }, [key]);

  const value = (store[key] as T) ?? fallback;
  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = (store[key] as T) ?? fallbackRef.current;
      const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      write(key, resolved);
      if (auth.user) {
        queue.push({ key, value: resolved, revert: prev, tries: 0 });
        flush();
      }
    },
    [key],
  );

  return [value, setValue] as const;
}

/* ------------------------------------------------------------- websocket */
let socket: WebSocket | null = null;
let retry = 0;
let pingTimer: number | undefined;

function wsUrl() {
  const proto = location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${location.host}/ws?token=${encodeURIComponent(getToken() || "")}&client=${CLIENT_ID}`;
}

function connect() {
  if (!auth.user || socket) return;
  auth.connecting = true;
  emitAuth();
  try {
    socket = new WebSocket(wsUrl());
  } catch {
    socket = null;
    return;
  }
  socket.onopen = () => {
    retry = 0;
    auth.connecting = false;
    emitAuth();
    pingTimer = window.setInterval(() => socket?.readyState === 1 && socket.send(JSON.stringify({ type: "ping" })), 25000);
  };
  socket.onmessage = (ev) => {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(ev.data as string);
    } catch {
      return;
    }
    switch (msg.type) {
      case "patch":
        if (msg.key && (msg as { by?: string }).by !== auth.user?.name) {
          write(String(msg.key), msg.value);
        }
        auth.lastSaved = Date.now();
        emitAuth();
        break;
      case "presence":
        auth.presence = (msg.names as string[]) ?? [];
        emitAuth();
        break;
      case "users":
        adminUsers.list = (msg.users as SessionUser[]) ?? [];
        emitAdmin();
        break;
      case "reload":
        void rehydrate();
        break;
      case "notice":
        onError(String(msg.text || ""), "info");
        break;
      case "typing":
        typingHooks.forEach((fn) => fn(msg as { by: string; text: string }));
        break;
      default:
        break;
    }
  };
  const drop = () => {
    if (pingTimer) window.clearInterval(pingTimer);
    socket = null;
    auth.connecting = false;
    emitAuth();
    if (!auth.user) return;
    retry = Math.min(retry + 1, 6);
    setTimeout(() => {
      connect();
      void syncMissed();
    }, 500 * 2 ** retry);
  };
  socket.onclose = drop;
  socket.onerror = () => socket?.close();
}

const typingHooks = new Set<(p: { by: string; text: string }) => void>();
export function useTyping(fn: (p: { by: string; text: string }) => void) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    const h = (p: { by: string; text: string }) => ref.current(p);
    typingHooks.add(h);
    return () => {
      typingHooks.delete(h);
    };
  }, []);
}

export function sendTyping(text: string) {
  if (socket?.readyState === 1) socket.send(JSON.stringify({ type: "typing", text }));
}

/** After a reconnect, pull anything we missed while offline. */
async function syncMissed() {
  try {
    const data = await api.bootstrap();
    for (const [key, value] of Object.entries(data.state || {})) write(key, value);
    adminUsers.list = data.users || [];
    adminUsers.audit = data.audit || [];
    emitAdmin();
    emitAuth();
  } catch {
    /* still offline */
  }
}

/* --------------------------------------------------------------- hydrate */
export async function rehydrate() {
  auth.ready = false;
  emitAuth();
  if (!getToken()) {
    auth.ready = true;
    emitAuth();
    return;
  }
  try {
    const data = await api.bootstrap();
    auth.user = data.user;
    for (const [key, value] of Object.entries(data.state || {})) write(key, value);
    adminUsers.list = data.users || [];
    adminUsers.audit = data.audit || [];
    emitAdmin();
    auth.ready = true;
    emitAuth();
    connect();
  } catch (err) {
    auth.user = null;
    auth.ready = true;
    emitAuth();
    if ((err as ApiError).status !== 401) onError((err as Error).message, "error");
  }
}

export async function signIn(email: string, password: string) {
  const { token } = await api.login(email, password);
  setToken(token);
  await rehydrate();
  return auth.user;
}

export async function signUp(name: string, email: string, password: string, invite?: string) {
  const { token } = await api.register(name, email, password, invite);
  setToken(token);
  await rehydrate();
  return auth.user;
}

export async function signOut() {
  try {
    await request("/api/auth/logout", { method: "POST" });
  } catch {
    /* ignore */
  }
  setToken(null);
  socket?.close();
  socket = null;
  auth.user = null;
  auth.presence = [];
  for (const key of Object.keys(store)) delete store[key];
  for (const key of Object.keys(listeners)) listeners.delete(key);
  emitAuth();
}

/** Ask every other device to refresh (used after an admin reset). */
export function notifyPeer(text: string) {
  if (socket?.readyState === 1) socket.send(JSON.stringify({ type: "notice", text }));
}

/* ----------------------------------------------------------- live stats */
let statTimer: number | undefined;
export function useServerStats() {
  const [stats, setStats] = useState<{ ok: boolean; users: number; clients: number; uptime: number; sockets: number } | null>(null);
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const s = await api.health();
        if (alive) setStats(s);
      } catch {
        if (alive) setStats(null);
      }
    };
    void tick();
    statTimer = window.setInterval(tick, 15000);
    return () => {
      alive = false;
      if (statTimer) window.clearInterval(statTimer);
    };
  }, []);
  return stats;
}

/** Re-run the bootstrap (admin reset, manual refresh). */
export async function hardRefresh() {
  await rehydrate();
}

/* ------------------------------------------------- polling (no-websocket) */
/**
 * Hosts without a WebSocket channel (Vercel serverless) still need cross-device
 * freshness. This polls the bootstrap document on a slow cadence and only when
 * the socket is not open, so realtime hosts keep their instant path.
 */
const POLL_MS = 30000;
let pollTimer: number | undefined;
let pollBusy = false;

export function startPolling() {
  if (pollTimer) return;
  pollTimer = window.setInterval(async () => {
    if (pollBusy) return;
    if (!auth.user || socket?.readyState === 1) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    pollBusy = true;
    try {
      const data = await api.bootstrap();
      for (const [key, value] of Object.entries(data.state || {})) write(key, value);
      adminUsers.list = data.users || [];
      adminUsers.audit = data.audit || [];
      emitAdmin();
      auth.lastSaved = Date.now();
      emitAuth();
    } catch {
      /* transient; the next tick retries */
    } finally {
      pollBusy = false;
    }
  }, POLL_MS);
}

export function stopPolling() {
  if (pollTimer) window.clearInterval(pollTimer);
  pollTimer = undefined;
}
