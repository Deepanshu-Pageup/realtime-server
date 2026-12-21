import type { RequestHandler } from "express";
import { AppError } from "../core/appError.js";
import { verifyJwt } from "./jwt.js";

export interface AuthenticatedUser {
  id: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const authHeader = req.header("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw AppError.unauthorized("Missing or invalid Authorization header");
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    throw AppError.unauthorized("Missing authentication token");
  }

  const payload = verifyJwt(token);
  req.user = {
    id: payload.sub,
    email: payload.email,
  };

  next();
};
