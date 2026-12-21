import crypto from "node:crypto";
import { env } from "../config/env.js";
import { AppError } from "../core/appError.js";

const SCRYPT_KEY_LENGTH = 64;
const JWT_HEADER_B64 = Buffer.from(
  JSON.stringify({ alg: "HS256", typ: "JWT" }),
).toString("base64url");

export interface JwtPayload {
  sub: string;
  email: string;
  iat: number;
  exp: number;
}

function deriveScryptKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, SCRYPT_KEY_LENGTH, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = await deriveScryptKey(password, salt);
  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const parts = storedHash.split(":");
  if (parts.length !== 2) {
    return false;
  }

  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex || !/^[a-f0-9]+$/i.test(expectedHex)) {
    return false;
  }

  const expectedBuf = Buffer.from(expectedHex, "hex");
  const actualBuf = await deriveScryptKey(password, salt);

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function signHmacSha256(data: string): string {
  return crypto
    .createHmac("sha256", env.JWT_SECRET)
    .update(data)
    .digest("base64url");
}

export function signJwt(input: { sub: string; email: string }): string {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + env.JWT_EXPIRES_IN_SECONDS;

  const payload: JwtPayload = {
    sub: input.sub,
    email: input.email,
    iat,
    exp,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signingInput = `${JWT_HEADER_B64}.${payloadB64}`;
  const signatureB64 = signHmacSha256(signingInput);

  return `${signingInput}.${signatureB64}`;
}

export function verifyJwt(token: string): JwtPayload {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw AppError.unauthorized("Invalid authentication token");
  }

  const [headerB64, payloadB64, providedSigB64] = parts;
  if (!headerB64 || !payloadB64 || !providedSigB64) {
    throw AppError.unauthorized("Invalid authentication token");
  }

  const expectedSigB64 = signHmacSha256(`${headerB64}.${payloadB64}`);
  const expectedBuf = Buffer.from(expectedSigB64, "utf8");
  const providedBuf = Buffer.from(providedSigB64, "utf8");

  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    throw AppError.unauthorized("Invalid authentication token");
  }

  let header: unknown;
  let payload: unknown;
  try {
    header = JSON.parse(Buffer.from(headerB64, "base64url").toString("utf8"));
    payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
  } catch {
    throw AppError.unauthorized("Invalid authentication token");
  }

  if (
    typeof header !== "object" ||
    header === null ||
    (header as { alg?: unknown }).alg !== "HS256"
  ) {
    throw AppError.unauthorized("Unsupported token algorithm");
  }

  const candidate = payload as Partial<JwtPayload> | null;
  if (
    !candidate ||
    typeof candidate.sub !== "string" ||
    typeof candidate.email !== "string" ||
    typeof candidate.iat !== "number" ||
    typeof candidate.exp !== "number"
  ) {
    throw AppError.unauthorized("Malformed token payload");
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (candidate.exp <= nowSeconds) {
    throw AppError.unauthorized("Authentication token has expired");
  }

  return {
    sub: candidate.sub,
    email: candidate.email,
    iat: candidate.iat,
    exp: candidate.exp,
  };
}
