import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Excalidraw } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw";
import { fetchBoard, triggerLayout } from "../api";
import { graphToElements } from "../graphToElements";
import type { BoardDetail } from "../types";

const POLL_INTERVAL = 2000;

export function BoardView() {
  const { id } = useParams<{ id: string }>();
  const [board, setBoard] = useState<BoardDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;

    const poll = async () => {
      try {
        const data = await fetchBoard(id);
        if (!active) return;
        setBoard(data);
        setInitialized(true);
      } catch (e) {
        if (!active) return;
        setError((e as Error).message);
      }
    };

    poll();
    const interval = setInterval(poll, POLL_INTERVAL);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [id]);

  useEffect(() => {
    if (!board || !apiRef.current) return;
    const elements = graphToElements(board);
    apiRef.current.updateScene({ elements, appState: {} });
  }, [board]);

  const handleLayout = async () => {
    if (!id) return;
    try {
      const data = await triggerLayout(id);
      setBoard(data);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (error) {
    return (
      <div style={{ padding: 20 }}>
        <p style={{ color: "red" }}>{error}</p>
        <Link to="/">Back to boards</Link>
      </div>
    );
  }

  if (!initialized) {
    return <div style={{ padding: 20 }}>Loading board...</div>;
  }

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 16px", borderBottom: "1px solid #eee" }}>
        <Link to="/">Boards</Link>
        <span style={{ fontWeight: 600 }}>{board?.name || "Untitled"}</span>
        <button onClick={handleLayout} style={{ marginLeft: "auto", padding: "4px 12px" }}>
          Auto Layout
        </button>
      </div>
      <div style={{ flex: 1 }}>
        <Excalidraw
          excalidrawAPI={(api) => {
            apiRef.current = api;
          }}
          initialData={{
            elements: board ? graphToElements(board) : [],
            appState: { viewBackgroundColor: "#ffffff" },
          }}
          UIOptions={{
            canvasActions: {
              changeViewBackgroundColor: false,
              clearCanvas: false,
              export: false,
              loadScene: false,
              saveToActiveFile: false,
              toggleTheme: false,
            },
            tools: {
              selection: true,
              rectangle: true,
              diamond: true,
              ellipse: true,
              arrow: true,
              text: true,
              eraser: true,
              line: false,
              freedraw: false,
              image: false,
            },
          }}
          validateEmbeddable={false}
        />
      </div>
    </div>
  );
}