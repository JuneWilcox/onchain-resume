import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// 允许通过环境变量或 CLI 覆盖 base（CI 会传入 --base），本地默认 "/"
const base = process.env.VITE_BASE || process.env.BASE_PATH || "/";

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    port: 3060,
  },
});


