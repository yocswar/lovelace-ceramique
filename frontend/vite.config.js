import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  test: {
    environment: "jsdom",
    setupFiles: "./src/tests/setup.js",
  },

  server: {
    watch: {
      usePolling: true,
      interval: 500,
    },

    proxy: {
      "/api": {
        target: "http://nginx:80",
        changeOrigin: true,
      },
    },
  },
});

