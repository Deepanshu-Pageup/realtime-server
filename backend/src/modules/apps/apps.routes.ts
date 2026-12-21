import { Router } from "express";
import { requireAuth } from "../../http/auth.middleware.js";
import {
  createAppHandler,
  deleteAppHandler,
  getAppByIdHandler,
  listAppsHandler,
  toggleAppHandler,
} from "./apps.controller.js";

export const appsRouter = Router();

appsRouter.use(requireAuth);

appsRouter.post("/", createAppHandler);
appsRouter.post("/list", listAppsHandler);
appsRouter.get("/:id", getAppByIdHandler);
appsRouter.patch("/:id/toggle", toggleAppHandler);
appsRouter.delete("/:id", deleteAppHandler);
