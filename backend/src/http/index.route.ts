import { Router } from "express";
import { appsRouter } from "../modules/apps/apps.routes.js";
import { eventRouter } from "./events.routes.js";

export const apiRouter = Router();

apiRouter.use("/apps", appsRouter);
apiRouter.use("/events", eventRouter);
