import { PrismaClient, type Prisma } from "@prisma/client";
import { logger } from "../utils/logger";

export const prisma = new PrismaClient({
  log: [
    { emit: "event", level: "error" },
    { emit: "event", level: "warn" }
  ]
});

prisma.$on("error", (e: Prisma.LogEvent) => {
  logger.error("Prisma error", { message: e.message, target: e.target });
});

prisma.$on("warn", (e: Prisma.LogEvent) => {
  logger.warn("Prisma warning", { message: e.message, target: e.target });
});

export async function connectDatabase() {
  try {
    await prisma.$connect();
    logger.info("Connected to database");
  } catch (err) {
    logger.error("Failed to connect to database", { err });
    throw err;
  }
}

export async function disconnectDatabase() {
  try {
    await prisma.$disconnect();
    logger.info("Disconnected from database");
  } catch (err) {
    logger.error("Failed to disconnect database", { err });
  }
}
