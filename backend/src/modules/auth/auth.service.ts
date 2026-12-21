import type { Prisma, User } from "../../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../core/appError.js";
import { hashPassword, signJwt, verifyPassword } from "../../http/jwt.js";
import type { LoginInput, RegisterInput } from "./auth.schema.js";

export type UserPublicInfo = Pick<
  User,
  "id" | "name" | "email" | "createdAt" | "updatedAt"
>;

export interface AuthResult {
  user: UserPublicInfo;
  token: string;
}

const userPublicSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw AppError.conflict("Email is already registered");
  }

  const password = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      password,
    },
    select: userPublicSelect,
  });

  const token = signJwt({ sub: user.id, email: user.email });
  return { user, token };
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findFirst({
    where: { email: input.email, deletedAt: null },
    select: {
      ...userPublicSelect,
      password: true,
    },
  });

  if (!user) {
    throw AppError.unauthorized("Invalid email or password");
  }

  const isValid = await verifyPassword(input.password, user.password);
  if (!isValid) {
    throw AppError.unauthorized("Invalid email or password");
  }

  const { password: _password, ...publicUser } = user;
  const token = signJwt({ sub: publicUser.id, email: publicUser.email });

  return { user: publicUser, token };
}

export async function getCurrentUser(userId: string): Promise<UserPublicInfo> {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: userPublicSelect,
  });

  if (!user) {
    throw AppError.notFound("User not found");
  }

  return user;
}
