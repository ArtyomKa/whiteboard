import { Router, type Request, type Response, type NextFunction } from "express";
import { randomUUID } from "crypto";
import type { Db } from "../db.js";

type PathParams = Record<string, string>;

export function createNodesRouter(db: Db) {
  const router = Router({ mergeParams: true });

  router.post("/", (req: Request<PathParams>, res: Response) => {
    const { id, label, type } = req.body;
    const boardId = req.params.boardId;

    const board = db.prepare("SELECT id FROM boards WHERE id = ?").get(boardId);
    if (!board) {
      res.status(404).json({ error: "Board not found" });
      return;
    }

    if (!label || !type) {
      res.status(400).json({ error: "label and type are required" });
      return;
    }

    const validTypes = ["rectangle", "diamond", "ellipse"];
    if (!validTypes.includes(type)) {
      res.status(400).json({ error: `type must be one of: ${validTypes.join(", ")}` });
      return;
    }

    const nodeId = id || randomUUID();
    db.prepare(
      "INSERT INTO nodes (id, board_id, label, type) VALUES (?, ?, ?, ?)"
    ).run(nodeId, boardId, label, type);

    const node = db.prepare("SELECT * FROM nodes WHERE id = ?").get(nodeId) as Record<string, unknown>;
    res.status(201).json({
      ...node,
      position_x: node.position_x ?? null,
      position_y: node.position_y ?? null,
      position_pinned: Boolean(node.position_pinned),
    });
  });

  router.patch("/:nodeId", (req: Request<PathParams>, res: Response) => {
    const { label, type } = req.body;
    const boardId = req.params.boardId;

    const node = db.prepare("SELECT * FROM nodes WHERE id = ? AND board_id = ?").get(req.params.nodeId, boardId) as Record<string, unknown> | undefined;
    if (!node) {
      res.status(404).json({ error: "Node not found" });
      return;
    }

    if (type) {
      const validTypes = ["rectangle", "diamond", "ellipse"];
      if (!validTypes.includes(type)) {
        res.status(400).json({ error: `type must be one of: ${validTypes.join(", ")}` });
        return;
      }
    }

    const updates: string[] = [];
    const values: unknown[] = [];

    if (label !== undefined) { updates.push("label = ?"); values.push(label); }
    if (type !== undefined) { updates.push("type = ?"); values.push(type); }
    updates.push("updated_at = datetime('now')");

    if (updates.length === 1) {
      res.json(node);
      return;
    }

    values.push(req.params.nodeId);
    db.prepare(`UPDATE nodes SET ${updates.join(", ")} WHERE id = ?`).run(...values);

    const updated = db.prepare("SELECT * FROM nodes WHERE id = ?").get(req.params.nodeId) as Record<string, unknown>;
    res.json({
      ...updated,
      position_x: updated.position_x ?? null,
      position_y: updated.position_y ?? null,
      position_pinned: Boolean(updated.position_pinned),
    });
  });

  router.delete("/:nodeId", (req: Request<PathParams>, res: Response) => {
    const boardId = req.params.boardId;
    const result = db.prepare("DELETE FROM nodes WHERE id = ? AND board_id = ?").run(req.params.nodeId, boardId);
    if (result.changes === 0) {
      res.status(404).json({ error: "Node not found" });
      return;
    }
    res.status(204).send();
  });

  router.patch("/:nodeId/position", (req: Request<PathParams>, res: Response) => {
    const { x, y, pinned } = req.body;
    const boardId = req.params.boardId;

    const node = db.prepare("SELECT * FROM nodes WHERE id = ? AND board_id = ?").get(req.params.nodeId, boardId) as Record<string, unknown> | undefined;
    if (!node) {
      res.status(404).json({ error: "Node not found" });
      return;
    }

    db.prepare(
      "UPDATE nodes SET position_x = ?, position_y = ?, position_pinned = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(x, y, pinned ? 1 : 0, req.params.nodeId);

    const updated = db.prepare("SELECT * FROM nodes WHERE id = ?").get(req.params.nodeId) as Record<string, unknown>;
    res.json({
      ...updated,
      position_x: updated.position_x ?? null,
      position_y: updated.position_y ?? null,
      position_pinned: Boolean(updated.position_pinned),
    });
  });

  return router;
}