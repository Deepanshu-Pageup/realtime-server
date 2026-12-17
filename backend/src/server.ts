import http from "node:http";
import { connectDB, disconnectDb } from "./config/db.js";
import { API_PREFIX, env } from "./config/env.js";
import { app } from "./app.js";
import { attachWebSocketServer } from "./ws/ws.server.js";

const server = http.createServer(app);
const wsServer = attachWebSocketServer(server);

let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  console.log(`Received ${signal}. Shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    console.error("Graceful shutdown timed out. Forcing exit.");
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  try {
    await wsServer.close();

    await new Promise<void>((resolve, reject) => {
      server.close((err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    });

    await disconnectDb();
    clearTimeout(forceExitTimer);
    console.log("HTTP server and database connections closed.");
    process.exit(0);
  } catch (err) {
    console.error("Error during shutdown:", err);
    process.exit(1);
  }
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

async function startServer(): Promise<void> {
  try {
    await connectDB();
    console.log("Database connected successfully.");

    server.listen(env.PORT, () => {
      console.log(
        `Realtime server listening on http://localhost:${env.PORT} (${API_PREFIX})`,
      );
    });
  } catch (err) {
    console.error("Failed to connect to database. Blocking server startup:", err);
    await disconnectDb().catch(() => undefined);
    process.exit(1);
  }
}

void startServer();
