export default function handler(_req, res) {
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ ok: true, node: process.version, hasDb: Boolean(process.env.POSTGRES_URL) }));
}
