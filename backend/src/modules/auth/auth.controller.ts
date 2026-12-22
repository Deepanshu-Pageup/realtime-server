import type { RequestHandler } from "express";
import { AppError } from "../../core/appError.js";
import { clearAuthCookie, setAuthCookie } from "../../http/cookies.js";
import { loginSchema, registerSchema } from "./auth.schema.js";
import { getCurrentUser, loginUser, registerUser } from "./auth.service.js";

export const registerHandler: RequestHandler = async (req, res) => {
  const input = registerSchema.parse(req.body);
  const result = await registerUser(input);

  setAuthCookie(res, result.token);

  res.status(201).json({
    ok: true,
    data: {
      user: result.user,
    },
  });
};

export const loginHandler: RequestHandler = async (req, res) => {
  const input = loginSchema.parse(req.body);
  const result = await loginUser(input);

  setAuthCookie(res, result.token);

  res.status(200).json({
    ok: true,
    data: {
      user: result.user,
    },
  });
};

export const logoutHandler: RequestHandler = (_req, res) => {
  clearAuthCookie(res);

  res.status(200).json({
    ok: true,
    message: "Logged out",
  });
};

export const meHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw AppError.unauthorized("Authentication required");
  }

  const user = await getCurrentUser(req.user.id);

  res.status(200).json({
    ok: true,
    data: user,
  });
};
