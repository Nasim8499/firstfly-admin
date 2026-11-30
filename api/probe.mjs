export default async function handler(_req, res) {
  res.setHeader("content-type", "application/json");
  try {
    const mod = await import("../server/index.mjs");
    await mod.ready;
    res.end(JSON.stringify({ ok: true, exports: Object.keys(mod), users: mod.db?.users?.length ?? 0 }));
  } catch (error) {
    res.end(JSON.stringify({ ok: false, name: error?.name, message: String(error?.message), stack: String(error?.stack).split("\n").slice(0, 4) }));
  }
}
