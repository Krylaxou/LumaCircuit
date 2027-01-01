import { defineConfig } from "vite";
import {fileURLToPath} from "node:url"
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react({jsxImportSource:"lc-local"})],
  resolve:{alias:{"lc-local/jsx-runtime":fileURLToPath(new URL("./src/i18n/jsx-runtime.ts",import.meta.url)),"lc-local/jsx-dev-runtime":"react/jsx-dev-runtime"}},
  base: "./",
  server: { host: "127.0.0.1", port: 5173, strictPort: true }
});
