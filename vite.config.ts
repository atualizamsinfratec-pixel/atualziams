import { defineConfig, loadEnv, type Plugin, type Connect } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

/** Faz as funções da pasta /api (as mesmas que a Vercel publica) funcionarem no computador. */
function apiLocal(): Plugin {
  const atender: Connect.NextHandleFunction = async (req, res, next) => {
    if (!req.url?.startsWith("/api/")) return next();
    const nome = req.url.split("?")[0]!.slice(5).replace(/[^\w-]/g, "");
    const arquivo = resolve(process.cwd(), "api", nome + ".js");
    if (!existsSync(arquivo)) return next();
    try {
      const modulo = await import(pathToFileURL(arquivo).href);
      await modulo.default(req, res);
    } catch {
      res.statusCode = 500;
      res.end("{}");
    }
  };
  return {
    name: "api-local",
    configureServer: (s) => void s.middlewares.use(atender),
    configurePreviewServer: (s) => void s.middlewares.use(atender),
  };
}

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ""));
  return {
    plugins: [react(), tailwindcss(), apiLocal()],
    server: { port: Number(process.env.PORT) || 5173 },
    build: { chunkSizeWarningLimit: 1200 },
  };
});
