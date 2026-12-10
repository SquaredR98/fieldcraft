import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Local tool only: never listen beyond this machine.
  server: { host: "127.0.0.1" },
  preview: { host: "127.0.0.1" },
});
