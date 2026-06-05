import dagre from "dagre";
import { randomUUID } from "crypto";
import type { Db } from "./db.js";

type NodeRow = {
  id: string;
  board_id: string;
  label: string;
  type: string;
  position_x: number | null;
  position_y: number | null;
  position_pinned: number;
  created_at: string;
  updated_at: string;
};

type EdgeRow = {
  id: string;
  board_id: string;
  source_node_id: string;
  target_node_id: string;
  label: string | null;
  created_at: string;
  updated_at: string;
};

export function runLayout(db: Db, boardId: string) {
  const nodes = db.prepare("SELECT * FROM nodes WHERE board_id = ?").all(boardId) as NodeRow[];
  const edges = db.prepare("SELECT * FROM edges WHERE board_id = ?").all(boardId) as EdgeRow[];

  const pinnedNodes = nodes.filter((n) => n.position_pinned);
  const unpinnedNodes = nodes.filter((n) => !n.position_pinned);

  if (unpinnedNodes.length === 0) return nodes;

  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "TB" });

  for (const node of nodes) {
    const width = node.type === "diamond" ? 120 : 160;
    const height = node.type === "diamond" ? 80 : 60;
    if (node.position_pinned && node.position_x !== null && node.position_y !== null) {
      g.setNode(node.id, { width, height, x: node.position_x, y: node.position_y });
    } else {
      g.setNode(node.id, { width, height });
    }
  }

  for (const edge of edges) {
    g.setEdge(edge.source_node_id, edge.target_node_id);
  }

  dagre.layout(g);

  const updateStmt = db.prepare(
    "UPDATE nodes SET position_x = ?, position_y = ?, position_pinned = 1, updated_at = datetime('now') WHERE id = ?"
  );

  const layoutUpdate = db.transaction(() => {
    for (const node of unpinnedNodes) {
      const layoutNode = g.node(node.id);
      if (layoutNode) {
        updateStmt.run(Math.round(layoutNode.x), Math.round(layoutNode.y), node.id);
      }
    }
  });

  layoutUpdate();

  return db.prepare("SELECT * FROM nodes WHERE board_id = ?").all(boardId) as NodeRow[];
}