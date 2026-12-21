import type { RequestHandler } from "express";
import { env } from "../config/env.js";

const ALLOWED_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS";
const ALLOWED_HEADERS =
  "Content-Type, Authorization, x-app-key, x-app-secret";

const allowedOrigins =
  env.CORS_ORIGIN === "*"
    ? null
    : new Set(
        env.CORS_ORIGIN.split(",")
          .map((origin) => origin.trim())
          .filter(Boolean),
      );

/**
 * Zero-dependency CORS middleware that handles OPTIONS preflight requests directly
 * (avoiding Express v5 wildcard route syntax issues) and allows auth/app headers.
 */
export const corsMiddleware: RequestHandler = (req, res, next) => {
  const requestOrigin = req.header("origin");

  if (allowedOrigins === null) {
    res.setHeader("Access-Control-Allow-Origin", "*");
  } else if (requestOrigin && allowedOrigins.has(requestOrigin)) {
    res.setHeader("Access-Control-Allow-Origin", requestOrigin);
    res.setHeader("Vary", "Origin");
  }

  res.setHeader("Access-Control-Allow-Methods", ALLOWED_METHODS);
  res.setHeader("Access-Control-Allow-Headers", ALLOWED_HEADERS);
  res.setHeader("Access-Control-Max-Age", "86400");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  next();
};
