import "dotenv/config";

import bcrypt from "bcrypt";
import { prisma } from "./config/database";
import { logger } from "./utils/logger";

async function seed() {
  const adminPasswordHash = await bcrypt.hash("AdminPassword123", 12);
  const userPasswordHash = await bcrypt.hash("UserPassword123", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@codecollab.local" },
    create: {
      username: "admin",
      email: "admin@codecollab.local",
      passwordHash: adminPasswordHash,
      emailVerified: true,
      isAdmin: true
    },
    update: {
      passwordHash: adminPasswordHash,
      emailVerified: true,
      isAdmin: true
    },
    select: { id: true, username: true, email: true }
  });

  const sampleUsers = [
    { username: "alice", email: "alice@codecollab.local" },
    { username: "bob", email: "bob@codecollab.local" },
    { username: "charlie", email: "charlie@codecollab.local" }
  ];

  for (const u of sampleUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      create: {
        username: u.username,
        email: u.email,
        passwordHash: userPasswordHash,
        emailVerified: true
      },
      update: {
        passwordHash: userPasswordHash,
        emailVerified: true
      }
    });
  }

  logger.info("Seed complete", { admin });
}

seed()
  .catch((err) => {
    logger.error("Seed failed", { err });
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
