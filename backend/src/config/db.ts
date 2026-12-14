import { prisma } from "./prisma.js";


export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect();
}

export async function connectDB(): Promise<void> {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;
}