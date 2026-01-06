import "dotenv/config";

import http from "http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import path from "path";
import { Server as SocketIOServer } from "socket.io";

import routes from "./routes";
import { API_PREFIX, ENV } from "./config/constants";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { disconnectRedis } from "./config/redis";
import { logger } from "./utils/logger";
import { rateLimitMiddleware } from "./middleware/ratelimit.middleware";
import { errorMiddleware } from "./middleware/error.middleware";

async function bootstrap() {
  await connectDatabase();

  const app = express();

  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(
    cors({
      origin: ENV.FRONTEND_URL,
      credentials: true
    })
  );
  app.use(compression());
  app.use(express.json({ limit: "2mb" }));
  app.use(morgan("combined"));
  app.use(rateLimitMiddleware);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  app.use(API_PREFIX, routes);

  app.use(errorMiddleware);

  const server = http.createServer(app);

  const io = new SocketIOServer(server, {
    cors: {
      origin: ENV.FRONTEND_URL,
      credentials: true
    }
  });

  io.on("connection", (socket) => {
    logger.info("Socket connected", { id: socket.id });

    socket.on("disconnect", () => {
      logger.info("Socket disconnected", { id: socket.id });
    });
  });

  server.listen(ENV.PORT, () => {
    logger.info(`Server listening on port ${ENV.PORT}`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}. Shutting down...`);
    server.close(async () => {
      await disconnectRedis();
      await disconnectDatabase();
      logger.info("Shutdown complete");
      process.exit(0);
    });

    setTimeout(() => {
      logger.error("Force shutdown after timeout");
      process.exit(1);
    }, 10_000).unref();
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

bootstrap().catch((err) => {
  logger.error("Fatal startup error", { err });
  process.exit(1);
});
