import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { reviewHandler } from "./src/api/reviewHandler";

// Middleware de desarrollo para /api/review (la clave ANTHROPIC_API_KEY se lee del entorno del servidor).
export default defineConfig({
  plugins: [
    react(),
    {
      name: "renova-api",
      configureServer(server) {
        server.middlewares.use("/api/review", (req, res) => {
          void reviewHandler(req as never, res as never);
        });
      },
    },
  ],
});
