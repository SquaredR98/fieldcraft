import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { engineAlias, engineDefine } from "./engine-alias";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: engineAlias },
  define: engineDefine,
  // Local tool only: never listen beyond this machine.
  server: { host: "127.0.0.1" },
  preview: { host: "127.0.0.1" },
});
