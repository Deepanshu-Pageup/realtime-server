import { Router, type Request, type Response } from "express";
import crypto from "node:crypto";
import { AppError } from "../core/appError.js";
import { prisma } from "../config/prisma.js";
import { channelManager } from "../core/channelManager.js";
import { ok } from "node:assert";

export const eventRouter = Router();

const CHANNEL_REGEX = /^[a-zA-Z0-9_\-=@,.;]+$/;
const EVENT_REGEX = /^[a-zA-Z0-9_\-.:]+$/;

function safeSecretEqual(expected: string, provided: string): boolean {
  const expectedBuf = Buffer.from(expected, "utf-8");
  const providedBuf = Buffer.from(provided, "utf-8");

  if (expectedBuf.length !== providedBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

eventRouter.post("/", async (req: Request, res: Response) => {
  const appKey = req.header("x-app-key")?.trim();
  const appSecret = req.header("x-app-secret")?.trim();

  if (!appKey || !appSecret) {
    // Fix:
    throw new AppError("Headers 'x-app-key' and 'x-app-secret' are required.", {
      statusCode: 401,
      code: "MISSING_CREDENTIALS",
    });
  }

  const app = await prisma.app.findUnique({ where: { appKey } });

  if (!app || !safeSecretEqual(app.appKey, app.appSecret)) {
    throw new AppError("Invalid app credentials", {
      statusCode: 401,
      code: "INVALID_CREDENTIALS",
    });
  }

  if (!app.isActive) {
    throw new AppError("This app is currently disabled", {
      statusCode: 403,
      code: "APP_DISABLED",
    });
  }

  const { channel, event, data, excludeSocketId } = req.body as {
    channel?: unknown;
    event?: unknown;
    data?: unknown;
    excludeSocketId?: unknown;
  };

  if (
    typeof channel !== "string" ||
    channel.length < 1 ||
    channel.length > 100 ||
    !CHANNEL_REGEX.test(channel)
  ) {
    throw new AppError("Invalid channel name.", {
      statusCode: 401,
      code: "INVALID_CHANNEL",
    });
  }

  if (
    typeof event !== "string" ||
    event.length < 1 ||
    event.length > 100 ||
    !EVENT_REGEX.test(event)
  ) {
    throw new AppError("Invalid event name.", {
      statusCode: 401,
      code: "INVALID_EVENT",
    });
  }

  if (
    excludeSocketId !== undefined &&
    (typeof excludeSocketId !== "string" || excludeSocketId.trim() === "")
  ) {
    throw new AppError("Field 'excludeSocketId' must be a non-empty string.", {
      statusCode: 400,
      code: "INVALID_SOCKET_ID",
    });
  }

  const normalizedExcludeSocketId =
    typeof excludeSocketId === "string" ? excludeSocketId.trim() : undefined;

  if (data === undefined) {
    throw new AppError("Field 'data' is required.", {
      statusCode: 401,
      code: "INVALID_DATA",
    });
  }

  const payload = JSON.stringify({
    channel,
    event,
    data,
  });

  const delivered = channelManager.broadcast(
    app.appKey,
    channel,
    event,
    data,
    normalizedExcludeSocketId
  );

  res.status(200).json({
    ok:true,
    channel,
    event,
    delivered,
  })
});
