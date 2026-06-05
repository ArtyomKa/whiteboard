import type { BoardDetail } from "./types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw";

const FONT_SIZE = 20;
const LINE_HEIGHT = 1.25;

function estimateTextSize(text: string): { width: number; height: number } {
  const lines = text.split("\n");
  const maxWidth = Math.max(...lines.map((line) => line.length * FONT_SIZE * 0.55));
  return {
    width: Math.max(maxWidth, 20),
    height: FONT_SIZE * LINE_HEIGHT * lines.length,
  };
}

const NODE_DIMENSIONS: Record<string, { width: number; height: number }> = {
  rectangle: { width: 160, height: 60 },
  diamond: { width: 120, height: 80 },
  ellipse: { width: 160, height: 60 },
};

function makeElementBase(id: string) {
  return {
    strokeColor: "#1e1e1e",
    backgroundColor: "transparent",
    fillStyle: "hachure" as const,
    strokeWidth: 1,
    strokeStyle: "solid" as const,
    roughness: 1,
    opacity: 100,
    seed: 0,
    version: 1,
    versionNonce: 0,
    index: null as string | null,
    isDeleted: false,
    groupIds: [] as string[],
    frameId: null as string | null,
    updated: Date.now(),
    link: null as string | null,
    locked: false,
    angle: 0 as import("@excalidraw/math").Radians,
  };
}

const GROUP_PADDING = 40;

function computeDefaultPositions(nodes: BoardDetail["nodes"]): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  const COLS = 4;
  const SPACING_X = 250;
  const SPACING_Y = 150;
  const OFFSET_X = 50;
  const OFFSET_Y = 50;

  nodes.forEach((node, i) => {
    if (node.position_x === null || node.position_y === null) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      positions.set(node.id, { x: OFFSET_X + col * SPACING_X, y: OFFSET_Y + row * SPACING_Y });
    } else {
      positions.set(node.id, { x: node.position_x, y: node.position_y });
    }
  });
  return positions;
}

export function graphToElements(board: BoardDetail): ExcalidrawElement[] {
  const elements: ExcalidrawElement[] = [];
  const defaultPositions = computeDefaultPositions(board.nodes);
  const nodePositions = new Map<string, { x: number; y: number; width: number; height: number }>();

  for (const node of board.nodes) {
    const dims = NODE_DIMENSIONS[node.type] ?? NODE_DIMENSIONS.rectangle;
    const pos = defaultPositions.get(node.id)!;
    const x = pos.x;
    const y = pos.y;
    nodePositions.set(node.id, { x, y, width: dims.width, height: dims.height });

    const boundElements: { id: string; type: "text" | "arrow" }[] = [
      { id: `label-${node.id}`, type: "text" as const },
    ];

    elements.push({
      id: `node-${node.id}`,
      type: node.type as "rectangle" | "diamond" | "ellipse",
      x,
      y,
      width: dims.width,
      height: dims.height,
      roundness: node.type === "rectangle" ? { type: 3 } : { type: 2 },
      boundElements,
      ...makeElementBase(`node-${node.id}`),
    } as ExcalidrawElement);

    const labelSize = estimateTextSize(node.label);
    const textPadding = 10;
    const labelWidth = Math.min(labelSize.width, dims.width - textPadding * 2);
    const labelHeight = labelSize.height;

    elements.push({
      id: `label-${node.id}`,
      type: "text",
      x: x + (dims.width - labelWidth) / 2,
      y: y + (dims.height - labelHeight) / 2,
      width: labelWidth,
      height: labelHeight,
      roundness: null,
      text: node.label,
      fontSize: FONT_SIZE,
      fontFamily: 1 as number & { _brand: "fontString" },
      textAlign: "center",
      verticalAlign: "middle",
      containerId: `node-${node.id}`,
      originalText: node.label,
      autoResize: true,
      lineHeight: LINE_HEIGHT as number & { _brand: "unitlessLineHeight" },
      boundElements: null,
      ...makeElementBase(`label-${node.id}`),
    } as ExcalidrawElement);
  }

  for (const edge of board.edges) {
    const srcPos = nodePositions.get(edge.source_node_id);
    const dstPos = nodePositions.get(edge.target_node_id);

    const startX = srcPos ? srcPos.x + srcPos.width / 2 : 0;
    const startY = srcPos ? srcPos.y + srcPos.height / 2 : 0;
    const endX = dstPos ? dstPos.x + dstPos.width / 2 : 0;
    const endY = dstPos ? dstPos.y + dstPos.height / 2 : 0;

    const sourceNode = board.nodes.find((n) => n.id === edge.source_node_id);
    if (sourceNode) {
      const shapeElement = elements.find((e) => e.id === `node-${sourceNode.id}`);
      if (shapeElement && shapeElement.boundElements) {
        (shapeElement.boundElements as { id: string; type: "text" | "arrow" }[]).push({
          id: `edge-${edge.id}`,
          type: "arrow",
        });
      }
    }

    const targetNode = board.nodes.find((n) => n.id === edge.target_node_id);
    if (targetNode) {
      const shapeElement = elements.find((e) => e.id === `node-${targetNode.id}`);
      if (shapeElement && shapeElement.boundElements) {
        (shapeElement.boundElements as { id: string; type: "text" | "arrow" }[]).push({
          id: `edge-${edge.id}`,
          type: "arrow",
        });
      }
    }

    const arrowBoundElements = edge.label
      ? [{ id: `edge-label-${edge.id}`, type: "text" as const }]
      : null;

    elements.push({
      id: `edge-${edge.id}`,
      type: "arrow",
      x: startX,
      y: startY,
      width: Math.abs(endX - startX),
      height: Math.abs(endY - startY),
      points: [[0, 0], [endX - startX, endY - startY]] as [number, number][],
      startBinding: { elementId: `node-${edge.source_node_id}`, focus: 0, gap: 1 },
      endBinding: { elementId: `node-${edge.target_node_id}`, focus: 0, gap: 1 },
      startArrowhead: null,
      endArrowhead: "arrow",
      lastCommittedPoint: null,
      elbowed: false,
      boundElements: arrowBoundElements,
      roundness: { type: 2 },
      ...makeElementBase(`edge-${edge.id}`),
    } as ExcalidrawElement);

    if (edge.label) {
      const midX = (startX + endX) / 2;
      const midY = (startY + endY) / 2;
      const edgeLabelSize = estimateTextSize(edge.label);

      elements.push({
        id: `edge-label-${edge.id}`,
        type: "text",
        x: midX - edgeLabelSize.width / 2,
        y: midY - edgeLabelSize.height / 2,
        width: edgeLabelSize.width,
        height: edgeLabelSize.height,
        roundness: null,
        text: edge.label,
        fontSize: FONT_SIZE,
        fontFamily: 1 as number & { _brand: "fontString" },
        textAlign: "center",
        verticalAlign: "middle",
        containerId: `edge-${edge.id}`,
        originalText: edge.label,
        autoResize: true,
        lineHeight: LINE_HEIGHT as number & { _brand: "unitlessLineHeight" },
        boundElements: null,
        ...makeElementBase(`edge-label-${edge.id}`),
      } as ExcalidrawElement);
    }
  }

  for (const group of board.groups) {
    const memberPositions = group.nodeIds
      .map((nid) => nodePositions.get(nid))
      .filter((p): p is { x: number; y: number; width: number; height: number } => p !== undefined);

    if (memberPositions.length === 0) continue;

    const minX = Math.min(...memberPositions.map((p) => p.x));
    const minY = Math.min(...memberPositions.map((p) => p.y));
    const maxX = Math.max(...memberPositions.map((p) => p.x + p.width));
    const maxY = Math.max(...memberPositions.map((p) => p.y + p.height));

    const gx = minX - GROUP_PADDING;
    const gy = minY - GROUP_PADDING;
    const gw = maxX - minX + GROUP_PADDING * 2;
    const gh = maxY - minY + GROUP_PADDING * 2;

    elements.push({
      ...makeElementBase(`group-${group.id}`),
      id: `group-${group.id}`,
      type: "rectangle",
      x: gx,
      y: gy,
      width: gw,
      height: gh,
      roundness: { type: 3 },
      boundElements: [{ id: `group-label-${group.id}`, type: "text" }],
      strokeStyle: "dashed",
      backgroundColor: "transparent",
    } as ExcalidrawElement);

    const groupLabelSize = estimateTextSize(group.name);
    elements.push({
      id: `group-label-${group.id}`,
      type: "text",
      x: gx + GROUP_PADDING,
      y: gy + GROUP_PADDING / 2,
      width: groupLabelSize.width,
      height: groupLabelSize.height,
      roundness: null,
      text: group.name,
      fontSize: FONT_SIZE,
      fontFamily: 1 as number & { _brand: "fontString" },
      textAlign: "left",
      verticalAlign: "top",
      containerId: null,
      originalText: group.name,
      autoResize: true,
      lineHeight: LINE_HEIGHT as number & { _brand: "unitlessLineHeight" },
      boundElements: null,
      ...makeElementBase(`group-label-${group.id}`),
    } as ExcalidrawElement);
  }

  return elements;
}