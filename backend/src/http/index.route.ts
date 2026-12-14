import { Router } from "express";
import { appsRouter } from "../modules/apps/apps.routes.js";

export const apiRouter = Router();

apiRouter.use("/apps", appsRouter);
