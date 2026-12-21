import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { reviewHandler } from "./src/api/reviewHandler";
import { portalHandler } from "./src/api/portalRoutes";

// Middleware de desarrollo para /api/review (la clave ANTHROPIC_API_KEY se lee del entorno del servidor)
// y para /api/portal (solicitudes y comprobantes por rol).
export default defineConfig({
  plugins: [
    react(),
    {
      name: "renova-api",
      configureServer(server) {
        server.middlewares.use("/api/review", (req, res) => {
          void reviewHandler(req as never, res as never);
        });
        server.middlewares.use("/api/portal", (req, res) => {
          void portalHandler(req as never, res as never);
        });
        // Connect quita el prefijo "/api/auth" de req.url; el manejador espera "/auth/…".
        server.middlewares.use("/api/auth", (req, res) => {
          const peticion = req as unknown as { url?: string };
          peticion.url = "/auth" + (peticion.url ?? "");
          void portalHandler(req as never, res as never);
        });
      },
    },
  ],
});
