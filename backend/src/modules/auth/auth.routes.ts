import { Router } from "express";
import { requireAuth } from "../../http/auth.middleware.js";
import {
  loginHandler,
  logoutHandler,
  meHandler,
  registerHandler,
} from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/register", registerHandler);
authRouter.post("/login", loginHandler);
authRouter.post("/logout", logoutHandler);
authRouter.get("/me", requireAuth, meHandler);
