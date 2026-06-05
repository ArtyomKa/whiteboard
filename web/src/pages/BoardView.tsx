import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Excalidraw } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI, ExcalidrawElement } from "@excalidraw/excalidraw";
import {
  fetchBoard,
  triggerLayout,
  addNode,
  addEdge,
  updateNodeLabel,
  updateNodePosition,
  deleteNode,
  deleteEdge,
  updateEdgeLabel,
  saveBoard,
  deleteBoard,
} from "../api";
import { graphToElements } from "../graphToElements";
import {
  detectNewNodeElements,
  detectDeletedNodeElements,
  detectDeletedEdgeElements,
  detectMovedNodeElements,
  detectEditedTextElements,
  detectNewArrowElements,
} from "../canvasSync";
import type { BoardDetail } from "../types";
import { useNavigate } from "react-router-dom";

const POLL_INTERVAL = 2000;
const POSITION_DEBOUNCE_MS = 300;
const LABEL_DEBOUNCE_MS = 500;

type EdgeMode = "idle" | "selectingSource" | "selectingTarget";

export function BoardView() {
  const { id } = useParams<{ id: string }>();
  const [board, setBoard] = useState<BoardDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const prevElementsRef = useRef<readonly ExcalidrawElement[]>([]);
  const isReconcilingRef = useRef(false);
  const initializedRef = useRef(false);
  const activeEditsRef = useRef<Set<string>>(new Set());
  const positionTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const labelTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const pollRef = useRef<(() => Promise<void>) | null>(null);

  const [edgeMode, setEdgeMode] = useState<EdgeMode>("idle");
  const [sourceNodeId, setSourceNodeId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editName, setEditName] = useState<string | null>(null);
  const navigate = useNavigate();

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

    pollRef.current = poll;
    poll();
    const interval = setInterval(poll, POLL_INTERVAL);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [id]);

  useEffect(() => {
    if (!board || !apiRef.current) return;
    let newElements = graphToElements(board);

    if (activeEditsRef.current.size > 0 && apiRef.current) {
      const currentScene = apiRef.current.getSceneElements();
      const currentById = new Map(
        currentScene.map((e: ExcalidrawElement) => [e.id, e]),
      );
      newElements = newElements.map((el) => {
        if (activeEditsRef.current.has(el.id)) {
          return currentById.get(el.id) || el;
        }
        return el;
      });
    }

    isReconcilingRef.current = true;
    prevElementsRef.current = newElements;
    apiRef.current.updateScene({ elements: newElements, appState: {} });
  }, [board]);

  useEffect(() => {
    return () => {
      positionTimersRef.current.forEach((timer) => clearTimeout(timer));
      labelTimersRef.current.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  const handleChange = useCallback(
    (elements: readonly ExcalidrawElement[], appState: Record<string, unknown>) => {
      const activeElements = elements.filter((e) => !(e as any).isDeleted);

      if (isReconcilingRef.current) {
        prevElementsRef.current = activeElements;
        isReconcilingRef.current = false;
        return;
      }

      if (!initializedRef.current) {
        prevElementsRef.current = activeElements;
        initializedRef.current = true;
        return;
      }

      if (!id) return;

      const prev = prevElementsRef.current;

      const newNodes = detectNewNodeElements(prev, activeElements);
      const deletedNodes = detectDeletedNodeElements(prev, activeElements);
      const deletedEdges = detectDeletedEdgeElements(prev, activeElements);
      const movedNodes = detectMovedNodeElements(prev, activeElements);
      const editedTexts = detectEditedTextElements(prev, activeElements);
      const newArrows = detectNewArrowElements(prev, activeElements);

      for (const el of newNodes) {
        const type = el.type as "rectangle" | "diamond" | "ellipse";
        addNode(id, "Untitled", type).then(async (node) => {
          await updateNodePosition(id, node.id, el.x, el.y);
          await pollRef.current?.();
        });
      }

      for (const el of newArrows) {
        const startBinding = (el as Record<string, unknown>)
          .startBinding as Record<string, unknown> | null;
        const endBinding = (el as Record<string, unknown>)
          .endBinding as Record<string, unknown> | null;
        if (startBinding && endBinding) {
          const sourceId = (startBinding.elementId as string).replace(
            /^node-/,
            "",
          );
          const targetId = (endBinding.elementId as string).replace(
            /^node-/,
            "",
          );
          addEdge(id, sourceId, targetId).then(async () => {
            await pollRef.current?.();
          });
        }
      }

      for (const el of deletedNodes) {
        const nodeId = el.id.replace(/^node-/, "");
        deleteNode(id, nodeId).then(async () => {
          await pollRef.current?.();
        });
      }

      for (const el of deletedEdges) {
        const edgeId = el.id.replace(/^edge-/, "");
        deleteEdge(id, edgeId).then(async () => {
          await pollRef.current?.();
        });
      }

      for (const el of movedNodes) {
        const nodeId = el.id.replace(/^node-/, "");
        activeEditsRef.current.add(el.id);
        activeEditsRef.current.add(`label-${nodeId}`);

        const existing = positionTimersRef.current.get(nodeId);
        if (existing) clearTimeout(existing);
        positionTimersRef.current.set(
          nodeId,
          setTimeout(async () => {
            await updateNodePosition(id, nodeId, el.x, el.y);
            await pollRef.current?.();
            activeEditsRef.current.delete(el.id);
            activeEditsRef.current.delete(`label-${nodeId}`);
            positionTimersRef.current.delete(nodeId);
          }, POSITION_DEBOUNCE_MS),
        );
      }

      for (const el of editedTexts) {
        const elAny = el as Record<string, unknown>;
        const containerId = elAny.containerId as string | null;
        const newText = elAny.text as string;
        if (!containerId) continue;

        activeEditsRef.current.add(el.id);

        const existing = labelTimersRef.current.get(el.id);
        if (existing) clearTimeout(existing);
        labelTimersRef.current.set(
          el.id,
          setTimeout(async () => {
            if (containerId.startsWith("node-")) {
              const nodeId = containerId.replace(/^node-/, "");
              await updateNodeLabel(id, nodeId, newText);
            } else if (containerId.startsWith("edge-")) {
              const edgeId = containerId.replace(/^edge-/, "");
              await updateEdgeLabel(id, edgeId, newText);
            }
            await pollRef.current?.();
            activeEditsRef.current.delete(el.id);
            labelTimersRef.current.delete(el.id);
          }, LABEL_DEBOUNCE_MS),
        );
      }

      if (edgeMode !== "idle") {
        const selectedElementIds = (appState.selectedElementIds ??
          {}) as Record<string, boolean>;
        const selectedNodeIds = Object.keys(selectedElementIds)
          .filter((key) => selectedElementIds[key])
          .filter((key) => key.startsWith("node-"));

        if (selectedNodeIds.length > 0) {
          const clickedNodeId = selectedNodeIds[0].replace(/^node-/, "");
          if (edgeMode === "selectingSource") {
            setSourceNodeId(clickedNodeId);
            setEdgeMode("selectingTarget");
          } else if (
            edgeMode === "selectingTarget" &&
            clickedNodeId !== sourceNodeId
          ) {
            if (sourceNodeId) {
              addEdge(id, sourceNodeId, clickedNodeId).then(async () => {
                await pollRef.current?.();
              });
            }
            setEdgeMode("idle");
            setSourceNodeId(null);
          }
        }
      }

      prevElementsRef.current = activeElements;
    },
    [id, edgeMode, sourceNodeId],
  );

  const handlePointerDown = useCallback(
    (
      _activeTool: unknown,
      pointerDownState: { hit?: { element?: { id: string } | null } },
    ) => {
      if (edgeMode === "idle") return;
      const element = pointerDownState.hit?.element;
      if (!element) return;
      if (!element.id.startsWith("node-")) return;

      const nodeId = element.id.replace(/^node-/, "");
      if (edgeMode === "selectingSource") {
        setSourceNodeId(nodeId);
        setEdgeMode("selectingTarget");
      } else if (edgeMode === "selectingTarget" && nodeId !== sourceNodeId) {
        if (id && sourceNodeId) {
          addEdge(id, sourceNodeId, nodeId).then(async () => {
            await pollRef.current?.();
          });
        }
        setEdgeMode("idle");
        setSourceNodeId(null);
      }
    },
    [edgeMode, sourceNodeId, id],
  );

  const handleAddNode = useCallback(
    async (type: "rectangle" | "diamond" | "ellipse") => {
      if (!id) return;
      try {
        await addNode(id, "Untitled", type);
        await pollRef.current?.();
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [id],
  );

  const handleStartEdge = useCallback(() => {
    setEdgeMode("selectingSource");
    setSourceNodeId(null);
    if (apiRef.current) {
      apiRef.current.setActiveTool({ type: "selection" });
    }
  }, []);

  const handleCancelEdge = useCallback(() => {
    setEdgeMode("idle");
    setSourceNodeId(null);
  }, []);

  const handleLayout = async () => {
    if (!id) return;
    try {
      const data = await triggerLayout(id);
      setBoard(data);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleSave = async () => {
    if (!id) return;
    const name = editName ?? board?.name ?? "";
    if (!name.trim()) return;
    setSaving(true);
    try {
      const data = await saveBoard(id, name.trim());
      setBoard(data);
      setEditName(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = async () => {
    if (!id) return;
    try {
      await deleteBoard(id);
      navigate("/");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && edgeMode !== "idle") {
        handleCancelEdge();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [edgeMode, handleCancelEdge]);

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
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "8px 16px",
          borderBottom: "1px solid #eee",
          flexWrap: "wrap",
        }}
      >
        <Link to="/">Boards</Link>
        {editName !== null ? (
          <>
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleSave(); if (e.key === "Escape") setEditName(null); }}
              autoFocus
              style={{ padding: "2px 6px", fontSize: 14 }}
            />
            <button onClick={handleSave} disabled={saving} style={{ padding: "4px 10px" }}>
              {saving ? "..." : "Save"}
            </button>
            <button onClick={() => setEditName(null)} style={{ padding: "4px 10px" }}>Cancel</button>
          </>
        ) : (
          <>
            <span style={{ fontWeight: 600 }}>{board?.name || "Untitled"}</span>
            <button onClick={() => setEditName(board?.name ?? "")} style={{ padding: "4px 10px" }}>
              Rename
            </button>
          </>
        )}
        {edgeMode === "idle" ? (
          <button onClick={handleStartEdge}>+ Edge</button>
        ) : (
          <>
            <button onClick={handleCancelEdge} style={{ color: "red" }}>
              Cancel Edge
            </button>
            <span style={{ fontStyle: "italic" }}>
              {edgeMode === "selectingSource"
                ? "Click source node"
                : `Click target node (source: ${sourceNodeId})`}
            </span>
          </>
        )}
        <button onClick={handleLayout} style={{ marginLeft: "auto", padding: "4px 12px" }}>
          Auto Layout
        </button>
        <button onClick={handleDiscard} style={{ padding: "4px 12px", color: "#c00" }}>
          Discard
        </button>
      </div>
      <div style={{ flex: 1, width: "100%", height: "100%", position: "relative" }}>
        <Excalidraw
          excalidrawAPI={(api) => {
            apiRef.current = api;
          }}
          initialData={{
            elements: board ? graphToElements(board) : [],
            appState: { viewBackgroundColor: "#ffffff" },
          }}
          onChange={handleChange}
          onPointerDown={handlePointerDown as never}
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
          style={{ width: "100%", height: "100%" }}
        />
      </div>
    </div>
  );
}