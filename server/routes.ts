import type { Express } from "express";
import { type Server } from "http";
import { setupSocket } from "./socket";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  setupSocket(httpServer);

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  return httpServer;
}
