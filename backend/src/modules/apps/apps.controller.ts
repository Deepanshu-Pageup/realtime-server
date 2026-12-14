import type { RequestHandler } from "express";
import { paginationQuerySchema } from "../../core/pagination.js";
import { appIdParamSchema, createAppSchema } from "./apps.schema.js";
import {
  createAppRecord,
  deleteAppRecord,
  listApps,
  toggleAppStatus,
} from "./apps.service.js";

export const createAppHandler: RequestHandler = async (req, res) => {
  const input = createAppSchema.parse(req.body);
  const app = await createAppRecord(input);

  res.status(201).json({
    ok: true,
    data: app,
  });
};

export const listAppsHandler: RequestHandler = async (req, res) => {
  const query = paginationQuerySchema.parse(req.query);
  const result = await listApps(query);

  res.status(200).json({
    ok: true,
    data: result.items,
    meta: result.meta,
  });
};

export const toggleAppHandler: RequestHandler = async (req, res) => {
  const { id } = appIdParamSchema.parse(req.params);
  const app = await toggleAppStatus(id);

  res.status(200).json({
    ok: true,
    data: app,
  });
};

export const deleteAppHandler: RequestHandler = async (req, res) => {
  const { id } = appIdParamSchema.parse(req.params);
  await deleteAppRecord(id);

  res.status(200).json({
    ok: true,
    message: "Project deleted",
  });
};
