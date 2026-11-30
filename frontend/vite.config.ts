import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// O frontend chama /api (caminho relativo). Em dev, o Vite repassa para o FastAPI
// em BACKEND_URL (padrão http://127.0.0.1:8000). Isso evita CORS e faz o "localhost"
// ser o da máquina onde o navegador roda, não o de quem embutiu o page host.
const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": { target: BACKEND_URL, changeOrigin: true },
    },
  },
  preview: {
    proxy: {
      "/api": { target: BACKEND_URL, changeOrigin: true },
    },
  },
});
