// Vercel serverless entry: the whole Express app handles every /api request.
import { app, ready } from "../server/index.mjs";

export default async function handler(req, res) {
  await ready;
  return app(req, res);
}
