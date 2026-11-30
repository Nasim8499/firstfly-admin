import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The API + realtime server runs separately (server/index.mjs, port 4000).
// Everything is proxied through 5173 so the browser only talks to one origin —
// which is what the sandboxed preview host requires.
export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:4000", changeOrigin: true },
      "/ws": { target: "ws://127.0.0.1:4000", ws: true, changeOrigin: true },
    },
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    strictPort: true,
    allowedHosts: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:4000", changeOrigin: true },
      "/ws": { target: "ws://127.0.0.1:4000", ws: true, changeOrigin: true },
    },
  },
  build: { target: "es2020", outDir: "dist" },
});
