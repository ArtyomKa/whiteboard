import { Router, type Request, type Response } from "express";
import { randomUUID } from "crypto";
import type { Db } from "../db.js";

type PathParams = Record<string, string>;

export function createGroupsRouter(db: Db) {
  const router = Router({ mergeParams: true });

  router.post("/", (req: Request<PathParams>, res: Response) => {
    const { name, nodeIds } = req.body;
    const boardId = req.params.boardId;

    const board = db.prepare("SELECT id FROM boards WHERE id = ?").get(boardId);
    if (!board) {
      res.status(404).json({ error: "Board not found" });
      return;
    }

    if (!name) {
      res.status(400).json({ error: "name is required" });
      return;
    }

    const id = randomUUID();
    const insertGroup = db.transaction(() => {
      db.prepare("INSERT INTO groups (id, board_id, name) VALUES (?, ?, ?)").run(id, boardId, name);
      for (const nodeId of (nodeIds ?? [])) {
        db.prepare("INSERT INTO group_nodes (group_id, node_id) VALUES (?, ?)").run(id, nodeId);
      }
    });
    insertGroup();

    const groupNodeIds = db.prepare("SELECT node_id, rowid FROM group_nodes WHERE group_id = ? ORDER BY rowid").all(id) as Record<string, unknown>[];
    res.status(201).json({
      id,
      name,
      nodeIds: groupNodeIds.map((gn) => gn.node_id),
    });
  });

  router.patch("/:groupId", (req: Request<PathParams>, res: Response) => {
    const { name, nodeIds } = req.body;
    const boardId = req.params.boardId;

    const group = db.prepare("SELECT * FROM groups WHERE id = ? AND board_id = ?").get(req.params.groupId, boardId) as Record<string, unknown> | undefined;
    if (!group) {
      res.status(404).json({ error: "Group not found" });
      return;
    }

    db.transaction(() => {
      if (name !== undefined) {
        db.prepare("UPDATE groups SET name = ?, updated_at = datetime('now') WHERE id = ?").run(name, req.params.groupId);
      }

      if (nodeIds !== undefined) {
        db.prepare("DELETE FROM group_nodes WHERE group_id = ?").run(req.params.groupId);
        for (const nodeId of nodeIds) {
          db.prepare("INSERT INTO group_nodes (group_id, node_id) VALUES (?, ?)").run(req.params.groupId, nodeId);
        }
      }
    })();

    const updatedGroup = db.prepare("SELECT * FROM groups WHERE id = ?").get(req.params.groupId) as Record<string, unknown>;
    const groupNodeIds = db.prepare("SELECT node_id, rowid FROM group_nodes WHERE group_id = ? ORDER BY rowid").all(req.params.groupId) as Record<string, unknown>[];
    res.json({
      ...updatedGroup,
      nodeIds: groupNodeIds.map((gn) => gn.node_id),
    });
  });

  router.delete("/:groupId", (req: Request<PathParams>, res: Response) => {
    const boardId = req.params.boardId;
    const result = db.prepare("DELETE FROM groups WHERE id = ? AND board_id = ?").run(req.params.groupId, boardId);
    if (result.changes === 0) {
      res.status(404).json({ error: "Group not found" });
      return;
    }
    res.status(204).send();
  });

  return router;
}