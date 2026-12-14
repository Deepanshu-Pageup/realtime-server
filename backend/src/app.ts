import cors from "cors";
import express, { type Express } from "express";
import { API_PREFIX, env } from "./config/env.js";
import { AppError } from "./core/appError.js";
import { errorMiddleware } from "./http/error.middleware.js";

export function createApp(): Express {
  const app = express();

  app.use(
    cors({
      origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(","),
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    res.status(200).json({
      ok: true,
      status: "healthy",
      version: env.API_VERSION,
      apiPrefix: API_PREFIX,
      timestamp: new Date().toISOString(),
    });
  });

  // Versioned API routes (e.g. `${API_PREFIX}/apps`, `${API_PREFIX}/apps/:appId/events`) will be mounted here.

  app.use((_req, _res, next) => {
    next(AppError.notFound("Route not found"));
  });

  app.use(errorMiddleware);

  return app;
}

export const app = createApp();
