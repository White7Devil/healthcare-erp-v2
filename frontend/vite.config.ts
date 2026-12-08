import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Forward API calls to Spring Boot so the browser sees a single origin (no CORS setup needed in dev).
    // DEV ONLY: the proxy attaches the HTTP Basic credentials, so no password ships in the browser bundle.
    // These match the defaults in backend application.properties. Replace with a real login flow later.
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true,
        headers: { Authorization: `Basic ${btoa("clerk:clerk-dev-password")}` },
      },
    },
  },
});
