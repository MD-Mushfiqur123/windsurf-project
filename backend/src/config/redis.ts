import Redis from "ioredis";
import { ENV } from "./constants";
import { logger } from "../utils/logger";

export const redis = new Redis(ENV.REDIS_URL, {
  maxRetriesPerRequest: 2
});

redis.on("connect", () => {
  logger.info("Connected to Redis");
});

redis.on("error", (err: unknown) => {
  logger.error("Redis error", { err });
});

export async function disconnectRedis() {
  try {
    await redis.quit();
    logger.info("Disconnected from Redis");
  } catch (err) {
    logger.error("Failed to disconnect Redis", { err });
  }
}
