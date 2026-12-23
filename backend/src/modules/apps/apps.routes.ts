import { Router } from "express";
import { requireAuth } from "../../http/auth.middleware.js";
import {
  authorizeChannelHandler,
  createAppHandler,
  deleteAppHandler,
  getAppByIdHandler,
  listAppsHandler,
  rotateSecretHandler,
  streamAppLogsHandler,
  toggleAppHandler,
} from "./apps.controller.js";

export const appsRouter = Router();

appsRouter.use(requireAuth);

appsRouter.post("/", createAppHandler);
appsRouter.post("/list", listAppsHandler);
appsRouter.get("/:id", getAppByIdHandler);
appsRouter.get("/:id/logs/stream", streamAppLogsHandler);
appsRouter.post("/:id/channel-auth", authorizeChannelHandler);
appsRouter.patch("/:id/toggle", toggleAppHandler);
appsRouter.post("/:id/rotate-secret", rotateSecretHandler);
appsRouter.delete("/:id", deleteAppHandler);
