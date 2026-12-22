import type { RequestHandler } from "express";
import { AppError } from "../core/appError.js";
import { AUTH_COOKIE_NAME, parseCookies } from "./cookies.js";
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
  const cookies = parseCookies(req.header("cookie"));
  let token = cookies[AUTH_COOKIE_NAME];

  if (!token) {
    const authHeader = req.header("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.slice("Bearer ".length).trim();
    }
  }

  if (!token) {
    throw AppError.unauthorized("Authentication required");
  }

  const payload = verifyJwt(token);
  req.user = {
    id: payload.sub,
    email: payload.email,
  };

  next();
};
