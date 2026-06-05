import { Router } from "express";
import { randomUUID } from "crypto";
import type { Db } from "../db.js";
import { runLayout } from "../layout.js";

export function createBoardsRouter(db: Db) {
  const router = Router();

  router.post("/", (req, res) => {
    const id = randomUUID();
    db.prepare("INSERT INTO boards (id) VALUES (?)").run(id);

    res.status(201).json({
      id,
      url: `http://localhost:3000/board/${id}`,
    });
  });

  router.get("/", (_req, res) => {
    const boards = db.prepare("SELECT * FROM boards").all();
    res.json(boards);
  });

  router.get("/:id", (req, res) => {
    const board = db
      .prepare("SELECT * FROM boards WHERE id = ?")
      .get(req.params.id) as Record<string, unknown> | undefined;

    if (!board) {
      res.status(404).json({ error: "Board not found" });
      return;
    }

    const nodes = db
      .prepare("SELECT * FROM nodes WHERE board_id = ?")
      .all(req.params.id);
    const edges = db
      .prepare("SELECT * FROM edges WHERE board_id = ?")
      .all(req.params.id);
    const groups = db
      .prepare("SELECT * FROM groups WHERE board_id = ?")
      .all(req.params.id);

    const groupNodes = db
      .prepare(
        "SELECT * FROM group_nodes WHERE group_id IN (SELECT id FROM groups WHERE board_id = ?)"
      )
      .all(req.params.id);

    const enrichedGroups = (groups as Record<string, unknown>[]).map((g) => ({
      ...g,
      nodeIds: (groupNodes as Record<string, unknown>[])
        .filter((gn) => gn.group_id === g.id)
        .map((gn) => gn.node_id),
    }));

    res.json({
      ...board,
      name: board.name ?? null,
      nodes,
      edges,
      groups: enrichedGroups,
    });
  });

  router.post("/:id/save", (req, res) => {
    const { name } = req.body;
    if (!name) {
      res.status(400).json({ error: "Name is required" });
      return;
    }

    const board = db
      .prepare("SELECT * FROM boards WHERE id = ?")
      .get(req.params.id) as Record<string, unknown> | undefined;

    if (!board) {
      res.status(404).json({ error: "Board not found" });
      return;
    }

    db.prepare("UPDATE boards SET name = ?, updated_at = datetime('now') WHERE id = ?").run(name, req.params.id);

    const updated = db
      .prepare("SELECT * FROM boards WHERE id = ?")
      .get(req.params.id) as Record<string, unknown>;

    res.json({ ...updated, name: updated.name ?? null });
  });

  router.delete("/:id", (req, res) => {
    const result = db.prepare("DELETE FROM boards WHERE id = ?").run(req.params.id);
    if (result.changes === 0) {
      res.status(404).json({ error: "Board not found" });
      return;
    }
    res.status(204).send();
  });

  router.post("/:id/layout", (req, res) => {
    const board = db.prepare("SELECT * FROM boards WHERE id = ?").get(req.params.id);
    if (!board) {
      res.status(404).json({ error: "Board not found" });
      return;
    }

    const nodes = runLayout(db, req.params.id);
    const edges = db.prepare("SELECT * FROM edges WHERE board_id = ?").all(req.params.id);
    const groups = db.prepare("SELECT * FROM groups WHERE board_id = ?").all(req.params.id);

    const groupNodes = db.prepare(
      "SELECT * FROM group_nodes WHERE group_id IN (SELECT id FROM groups WHERE board_id = ?)"
    ).all(req.params.id);

    const enrichedLayoutGroups = (groups as Record<string, unknown>[]).map((g) => ({
      ...g,
      nodeIds: (groupNodes as Record<string, unknown>[])
        .filter((gn) => gn.group_id === g.id)
        .map((gn) => gn.node_id),
    }));

    res.json({
      ...board,
      nodes: (nodes as Record<string, unknown>[]).map((n) => ({
        ...n,
        position_x: n.position_x ?? null,
        position_y: n.position_y ?? null,
        position_pinned: Boolean(n.position_pinned),
      })),
      edges,
      groups: enrichedLayoutGroups,
    });
  });

  return router;
}