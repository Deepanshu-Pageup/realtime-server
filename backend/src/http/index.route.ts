import { Router } from "express";
import { appsRouter } from "../modules/apps/apps.routes.js";
import { authRouter } from "../modules/auth/auth.routes.js";
import { eventRouter } from "./events.routes.js";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/apps", appsRouter);
apiRouter.use("/events", eventRouter);
