import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// 独立原型：无后端、无代理。`@ai4humanities/shared` 指向本仓库内联的 src/shared。
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "@ai4humanities/shared": fileURLToPath(new URL("./src/shared/index.ts", import.meta.url))
    }
  },
  server: {
    host: "0.0.0.0",
    port: 5173,
    // 用主机名/内网域名访问时放行（本地 localhost 默认已放行）。
    allowedHosts: [".ts.net", ".local"]
  }
});
