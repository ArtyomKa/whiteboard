import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchBoards, createBoard } from "../api";
import type { Board } from "../types";

export function BoardList() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBoards()
      .then(setBoards)
      .catch((e) => setError(e.message));
  }, []);

  const handleCreate = async () => {
    try {
      const { id } = await createBoard();
      window.location.href = `/board/${id}`;
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: "40px auto", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1>Whiteboards</h1>
        <button onClick={handleCreate} style={{ padding: "8px 16px", cursor: "pointer" }}>
          New Board
        </button>
      </div>
      {error && <p style={{ color: "red" }}>{error}</p>}
      {boards.length === 0 ? (
        <p>No boards yet. Create one to get started.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {boards.map((board) => (
            <li key={board.id} style={{ padding: "8px 0", borderBottom: "1px solid #eee" }}>
              <Link to={`/board/${board.id}`} style={{ textDecoration: "none", color: "#333" }}>
                {board.name || "Untitled"}
              </Link>
              <span style={{ marginLeft: 12, color: "#999", fontSize: 13 }}>
                {new Date(board.created_at).toLocaleDateString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}