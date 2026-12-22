import { disconnectDb } from "../src/config/db.js";
import { prisma } from "../src/config/prisma.js";
import { hashPassword } from "../src/http/jwt.js";

const ADMIN_NAME = process.env["SEED_ADMIN_NAME"]?.trim() || "Admin";
const ADMIN_EMAIL = (
  process.env["SEED_ADMIN_EMAIL"]?.trim() || "admin@realtime.local"
).toLowerCase();
const ADMIN_PASSWORD =
  process.env["SEED_ADMIN_PASSWORD"]?.trim() || "Admin@12345";

async function seed(): Promise<void> {
  const password = await hashPassword(ADMIN_PASSWORD);

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {
      name: ADMIN_NAME,
      password,
      deletedAt: null,
    },
    create: {
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  console.log("Seeded admin user:", {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    password: ADMIN_PASSWORD,
  });
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDb();
  });
