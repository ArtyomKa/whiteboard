import type { Board, BoardDetail } from "./types";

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