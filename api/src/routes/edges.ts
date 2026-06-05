import { Router, type Request, type Response } from "express";
import { randomUUID } from "crypto";
import type { Db } from "../db.js";

type PathParams = Record<string, string>;

export function createEdgesRouter(db: Db) {
  const router = Router({ mergeParams: true });

  router.post("/", (req: Request<PathParams>, res: Response) => {
    const { sourceNodeId, targetNodeId, label } = req.body;
    const boardId = req.params.boardId;

    const board = db.prepare("SELECT id FROM boards WHERE id = ?").get(boardId);
    if (!board) {
      res.status(404).json({ error: "Board not found" });
      return;
    }

    if (!sourceNodeId || !targetNodeId) {
      res.status(400).json({ error: "sourceNodeId and targetNodeId are required" });
      return;
    }

    const sourceNode = db.prepare("SELECT id FROM nodes WHERE id = ? AND board_id = ?").get(sourceNodeId, boardId);
    const targetNode = db.prepare("SELECT id FROM nodes WHERE id = ? AND board_id = ?").get(targetNodeId, boardId);

    if (!sourceNode || !targetNode) {
      res.status(400).json({ error: "Source and target nodes must exist in this board" });
      return;
    }

    const id = randomUUID();
    db.prepare(
      "INSERT INTO edges (id, board_id, source_node_id, target_node_id, label) VALUES (?, ?, ?, ?, ?)"
    ).run(id, boardId, sourceNodeId, targetNodeId, label ?? null);

    const edge = db.prepare("SELECT * FROM edges WHERE id = ?").get(id) as Record<string, unknown>;
    res.status(201).json({ ...edge, label: edge.label ?? null });
  });

  router.patch("/:edgeId", (req: Request<PathParams>, res: Response) => {
    const { label } = req.body;
    const boardId = req.params.boardId;

    const edge = db.prepare("SELECT * FROM edges WHERE id = ? AND board_id = ?").get(req.params.edgeId, boardId) as Record<string, unknown> | undefined;
    if (!edge) {
      res.status(404).json({ error: "Edge not found" });
      return;
    }

    db.prepare("UPDATE edges SET label = ?, updated_at = datetime('now') WHERE id = ?").run(label ?? null, req.params.edgeId);

    const updated = db.prepare("SELECT * FROM edges WHERE id = ?").get(req.params.edgeId) as Record<string, unknown>;
    res.json({ ...updated, label: updated.label ?? null });
  });

  router.delete("/:edgeId", (req: Request<PathParams>, res: Response) => {
    const boardId = req.params.boardId;
    const result = db.prepare("DELETE FROM edges WHERE id = ? AND board_id = ?").run(req.params.edgeId, boardId);
    if (result.changes === 0) {
      res.status(404).json({ error: "Edge not found" });
      return;
    }
    res.status(204).send();
  });

  return router;
}