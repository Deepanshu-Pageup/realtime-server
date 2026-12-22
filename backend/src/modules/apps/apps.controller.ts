import type { Request, RequestHandler } from "express";
import { AppError } from "../../core/appError.js";
import {
  appIdParamSchema,
  createAppSchema,
  listAppsSchema,
} from "./apps.schema.js";
import {
  createAppRecord,
  deleteAppRecord,
  getAppById,
  listApps,
  rotateAppSecret,
  toggleAppStatus,
} from "./apps.service.js";

function getOwnerId(req: Request): string {
  if (!req.user) {
    throw AppError.unauthorized("Authentication required");
  }
  return req.user.id;
}

export const createAppHandler: RequestHandler = async (req, res) => {
  const userId = getOwnerId(req);
  const input = createAppSchema.parse(req.body);
  const app = await createAppRecord(input, userId);

  res.status(201).json({
    ok: true,
    data: app,
  });
};

export const listAppsHandler: RequestHandler = async (req, res) => {
  const userId = getOwnerId(req);
  const input = listAppsSchema.parse(req.body ?? {});
  const result = await listApps(input, userId);

  res.status(200).json({
    ok: true,
    data: result.items,
    meta: result.meta,
  });
};

export const getAppByIdHandler: RequestHandler = async (req, res) => {
  const userId = getOwnerId(req);
  const { id } = appIdParamSchema.parse(req.params);
  const app = await getAppById(id, userId);

  res.status(200).json({
    ok: true,
    data: app,
  });
};

export const toggleAppHandler: RequestHandler = async (req, res) => {
  const userId = getOwnerId(req);
  const { id } = appIdParamSchema.parse(req.params);
  const app = await toggleAppStatus(id, userId);

  res.status(200).json({
    ok: true,
    data: app,
  });
};

export const deleteAppHandler: RequestHandler = async (req, res) => {
  const userId = getOwnerId(req);
  const { id } = appIdParamSchema.parse(req.params);
  await deleteAppRecord(id, userId);

  res.status(200).json({
    ok: true,
    message: "Project deleted",
  });
};

export const rotateSecretHandler: RequestHandler = async (req, res) => {
  const userId = getOwnerId(req);
  const { id } = appIdParamSchema.parse(req.params);
  const app = await rotateAppSecret(id, userId);

  res.status(200).json({
    ok: true,
    data: app,
  });
};
