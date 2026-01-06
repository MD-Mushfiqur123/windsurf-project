import rateLimit from "express-rate-limit";
import RedisStore from "rate-limit-redis";
import { redis } from "../config/redis";
import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from "../config/constants";

export const rateLimitMiddleware = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  limit: RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    sendCommand: (command: string, ...args: string[]) => {
      return redis.call(command, ...args) as unknown as Promise<unknown>;
    }
  })
});
