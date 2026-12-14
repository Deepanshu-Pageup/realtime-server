import cors from "cors";
import express, { type Express } from "express";
import swaggerUi from "swagger-ui-express";
import { API_PREFIX, env } from "./config/env.js";
import { AppError } from "./core/appError.js";
import { openApiSpec } from "./docs/openapi.js";
import { errorMiddleware } from "./http/error.middleware.js";
import { apiRouter } from "./http/index.route.js";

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

  app.get("/openapi.json", (_req, res) => {
    res.status(200).json(openApiSpec);
  });

  app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use(API_PREFIX, apiRouter);

  app.use((_req, _res, next) => {
    next(AppError.notFound("Route not found"));
  });

  app.use(errorMiddleware);

  return app;
}

export const app = createApp();
