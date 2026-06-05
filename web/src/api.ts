import type { Board, BoardDetail, Node, Edge } from "./types";

const API_BASE = "/api";

export async function fetchBoards(): Promise<Board[]> {
  const res = await fetch(`${API_BASE}/boards`);
  if (!res.ok) throw new Error(`Failed to fetch boards: ${res.statusText}`);
  return res.json();
}

export async function fetchBoard(id: string): Promise<BoardDetail> {
  const res = await fetch(`${API_BASE}/boards/${id}`);
  if (!res.ok) throw new Error(`Failed to fetch board: ${res.statusText}`);
  return res.json();
}

export async function createBoard(): Promise<{ id: string; url: string }> {
  const res = await fetch(`${API_BASE}/boards`, { method: "POST" });
  if (!res.ok) throw new Error(`Failed to create board: ${res.statusText}`);
  return res.json();
}

export async function triggerLayout(id: string): Promise<BoardDetail> {
  const res = await fetch(`${API_BASE}/boards/${id}/layout`, { method: "POST" });
  if (!res.ok) throw new Error(`Failed to trigger layout: ${res.statusText}`);
  return res.json();
}

export async function addNode(boardId: string, label: string, type: "rectangle" | "diamond" | "ellipse"): Promise<Node> {
  const res = await fetch(`${API_BASE}/boards/${boardId}/nodes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ label, type }),
  });
  if (!res.ok) throw new Error(`Failed to add node: ${res.statusText}`);
  return res.json();
}

export async function updateNodeLabel(boardId: string, nodeId: string, label: string): Promise<Node> {
  const res = await fetch(`${API_BASE}/boards/${boardId}/nodes/${nodeId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ label }),
  });
  if (!res.ok) throw new Error(`Failed to update node label: ${res.statusText}`);
  return res.json();
}

export async function updateNodePosition(boardId: string, nodeId: string, x: number, y: number): Promise<Node> {
  const res = await fetch(`${API_BASE}/boards/${boardId}/nodes/${nodeId}/position`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ x, y, pinned: true }),
  });
  if (!res.ok) throw new Error(`Failed to update node position: ${res.statusText}`);
  return res.json();
}

export async function deleteNode(boardId: string, nodeId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/boards/${boardId}/nodes/${nodeId}`, {
    method: "DELETE",
  });
  if (!res.ok && res.status !== 404) throw new Error(`Failed to delete node: ${res.statusText}`);
}

export async function addEdge(boardId: string, sourceNodeId: string, targetNodeId: string, label?: string): Promise<Edge> {
  const body: Record<string, string> = { sourceNodeId, targetNodeId };
  if (label) body.label = label;
  const res = await fetch(`${API_BASE}/boards/${boardId}/edges`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Failed to add edge: ${res.statusText}`);
  return res.json();
}

export async function updateEdgeLabel(boardId: string, edgeId: string, label: string): Promise<Edge> {
  const res = await fetch(`${API_BASE}/boards/${boardId}/edges/${edgeId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ label }),
  });
  if (!res.ok) throw new Error(`Failed to update edge label: ${res.statusText}`);
  return res.json();
}

export async function deleteEdge(boardId: string, edgeId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/boards/${boardId}/edges/${edgeId}`, {
    method: "DELETE",
  });
  if (!res.ok && res.status !== 404) throw new Error(`Failed to delete edge: ${res.statusText}`);
}

export async function saveBoard(id: string, name: string): Promise<BoardDetail> {
  const res = await fetch(`${API_BASE}/boards/${id}/save`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error(`Failed to save board: ${res.statusText}`);
  return res.json();
}

export async function deleteBoard(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/boards/${id}`, { method: "DELETE" });
  if (!res.ok && res.status !== 404) throw new Error(`Failed to delete board: ${res.statusText}`);
}