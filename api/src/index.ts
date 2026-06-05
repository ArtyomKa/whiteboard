import express from "express";
import { createDb } from "./db.js";
import { createBoardsRouter } from "./routes/boards.js";
import { createNodesRouter } from "./routes/nodes.js";
import { createEdgesRouter } from "./routes/edges.js";
import { createGroupsRouter } from "./routes/groups.js";

export function createApp(dbOverride?: ReturnType<typeof createDb>) {
  const app = express();
  const db = dbOverride ?? createDb(true);

  app.use(express.json());
  app.use("/api/boards", createBoardsRouter(db));
  app.use("/api/boards/:boardId/nodes", createNodesRouter(db));
  app.use("/api/boards/:boardId/edges", createEdgesRouter(db));
  app.use("/api/boards/:boardId/groups", createGroupsRouter(db));

  return app;
}

export { createDb };