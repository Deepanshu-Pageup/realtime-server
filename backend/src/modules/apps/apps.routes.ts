import { Router } from "express";
import {
  createAppHandler,
  deleteAppHandler,
  listAppsHandler,
  toggleAppHandler,
} from "./apps.controller.js";

export const appsRouter = Router();

appsRouter.post("/", createAppHandler);
appsRouter.get("/", listAppsHandler);
appsRouter.patch("/:id/toggle", toggleAppHandler);
appsRouter.delete("/:id", deleteAppHandler);
