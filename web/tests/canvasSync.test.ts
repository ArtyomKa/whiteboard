import { describe, it, expect } from "vitest";
import {
  detectNewNodeElements,
  detectDeletedNodeElements,
  detectDeletedEdgeElements,
  detectMovedNodeElements,
  detectEditedTextElements,
  detectNewArrowElements,
} from "../src/canvasSync";
import type { ExcalidrawElement } from "@excalidraw/excalidraw";

function makeElement(overrides: Record<string, unknown> = {}): ExcalidrawElement {
  return {
    id: "el-1",
    type: "rectangle",
    x: 0,
    y: 0,
    width: 160,
    height: 60,
    strokeColor: "#1e1e1e",
    backgroundColor: "transparent",
    fillStyle: "hachure",
    strokeWidth: 1,
    strokeStyle: "solid",
    roughness: 1,
    opacity: 100,
    seed: 0,
    version: 1,
    versionNonce: 0,
    ...overrides,
  } as unknown as ExcalidrawElement;
}

function makeNodeElement(nodeId: string, overrides: Record<string, unknown> = {}): ExcalidrawElement {
  return makeElement({
    id: `node-${nodeId}`,
    type: "rectangle",
    x: 100,
    y: 200,
    ...overrides,
  });
}

function makeArrowElement(id: string, overrides: Record<string, unknown> = {}): ExcalidrawElement {
  return makeElement({
    id,
    type: "arrow",
    ...overrides,
  });
}

function makeTextElement(id: string, overrides: Record<string, unknown> = {}): ExcalidrawElement {
  return makeElement({
    id,
    type: "text",
    text: "Hello",
    containerId: null,
    ...overrides,
  });
}

describe("detectNewNodeElements", () => {
  it("returns new shape elements not in previous", () => {
    const prev: ExcalidrawElement[] = [];
    const curr = [
      makeElement({ id: "abc123", type: "rectangle" }),
    ];

    const result = detectNewNodeElements(prev, curr);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("abc123");
  });

  it("excludes elements already in previous", () => {
    const el = makeElement({ id: "abc123", type: "rectangle" });
    const prev = [el];
    const curr = [el];

    const result = detectNewNodeElements(prev, curr);
    expect(result).toHaveLength(0);
  });

  it("excludes elements with node- prefix", () => {
    const curr = [
      makeElement({ id: "node-1", type: "rectangle" }),
    ];

    const result = detectNewNodeElements([], curr);
    expect(result).toHaveLength(0);
  });

  it("excludes elements with group- prefix", () => {
    const curr = [
      makeElement({ id: "group-1", type: "rectangle" }),
    ];

    const result = detectNewNodeElements([], curr);
    expect(result).toHaveLength(0);
  });

  it("excludes elements with label- prefix", () => {
    const curr = [
      makeElement({ id: "label-1", type: "text" }),
    ];

    const result = detectNewNodeElements([], curr);
    expect(result).toHaveLength(0);
  });

  it("excludes elements with edge- prefix", () => {
    const curr = [
      makeElement({ id: "edge-1", type: "arrow" }),
    ];

    const result = detectNewNodeElements([], curr);
    expect(result).toHaveLength(0);
  });

  it("only includes rectangle, diamond, and ellipse types", () => {
    const curr = [
      makeElement({ id: "rect1", type: "rectangle" }),
      makeElement({ id: "diam1", type: "diamond" }),
      makeElement({ id: "ell1", type: "ellipse" }),
      makeElement({ id: "arr1", type: "arrow" }),
      makeElement({ id: "txt1", type: "text" }),
    ];

    const result = detectNewNodeElements([], curr);
    expect(result).toHaveLength(3);
    expect(result.map(e => e.id)).toEqual(["rect1", "diam1", "ell1"]);
  });

  it("detects new shapes among existing managed elements", () => {
    const prev = [
      makeNodeElement("1"),
      makeElement({ id: "label-1", type: "text" }),
    ];
    const curr = [
      ...prev,
      makeElement({ id: "new-shape", type: "diamond" }),
    ];

    const result = detectNewNodeElements(prev, curr);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("new-shape");
  });
});

describe("detectDeletedNodeElements", () => {
  it("returns elements with node- prefix that were removed", () => {
    const prev = [
      makeNodeElement("1"),
      makeNodeElement("2"),
    ];
    const curr = [makeNodeElement("1")];

    const result = detectDeletedNodeElements(prev, curr);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("node-2");
  });

  it("returns empty when no nodes deleted", () => {
    const prev = [makeNodeElement("1")];
    const curr = [makeNodeElement("1")];

    const result = detectDeletedNodeElements(prev, curr);
    expect(result).toHaveLength(0);
  });

  it("ignores elements without node- prefix", () => {
    const prev = [
      makeElement({ id: "random-shape", type: "rectangle" }),
    ];
    const curr: ExcalidrawElement[] = [];

    const result = detectDeletedNodeElements(prev, curr);
    expect(result).toHaveLength(0);
  });
});

describe("detectDeletedEdgeElements", () => {
  it("returns arrow elements with edge- prefix that were removed", () => {
    const prev = [
      makeArrowElement("edge-1"),
      makeArrowElement("edge-2"),
    ];
    const curr = [makeArrowElement("edge-1")];

    const result = detectDeletedEdgeElements(prev, curr);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("edge-2");
  });

  it("excludes edge-label- prefixed text elements", () => {
    const prev = [
      makeArrowElement("edge-1"),
      makeTextElement("edge-label-1"),
    ];
    const curr: ExcalidrawElement[] = [];

    const result = detectDeletedEdgeElements(prev, curr);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("edge-1");
  });

  it("ignores elements without edge- prefix", () => {
    const prev = [
      makeArrowElement("random-arrow"),
    ];
    const curr: ExcalidrawElement[] = [];

    const result = detectDeletedEdgeElements(prev, curr);
    expect(result).toHaveLength(0);
  });
});

describe("detectMovedNodeElements", () => {
  it("returns node elements whose position changed", () => {
    const prev = [makeNodeElement("1", { x: 100, y: 200 })];
    const curr = [makeNodeElement("1", { x: 150, y: 250 })];

    const result = detectMovedNodeElements(prev, curr);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("node-1");
  });

  it("returns empty when positions unchanged", () => {
    const prev = [makeNodeElement("1", { x: 100, y: 200 })];
    const curr = [makeNodeElement("1", { x: 100, y: 200 })];

    const result = detectMovedNodeElements(prev, curr);
    expect(result).toHaveLength(0);
  });

  it("ignores elements without node- prefix", () => {
    const prev = [makeElement({ id: "random-shape", type: "rectangle", x: 100, y: 200 })];
    const curr = [makeElement({ id: "random-shape", type: "rectangle", x: 150, y: 250 })];

    const result = detectMovedNodeElements(prev, curr);
    expect(result).toHaveLength(0);
  });

  it("detects x change only", () => {
    const prev = [makeNodeElement("1", { x: 100, y: 200 })];
    const curr = [makeNodeElement("1", { x: 101, y: 200 })];

    const result = detectMovedNodeElements(prev, curr);
    expect(result).toHaveLength(1);
  });

  it("detects y change only", () => {
    const prev = [makeNodeElement("1", { x: 100, y: 200 })];
    const curr = [makeNodeElement("1", { x: 100, y: 201 })];

    const result = detectMovedNodeElements(prev, curr);
    expect(result).toHaveLength(1);
  });
});

describe("detectEditedTextElements", () => {
  it("returns text elements with node- containerId whose text changed", () => {
    const prev = [
      makeTextElement("label-1", { containerId: "node-1", text: "Old Label" }),
    ];
    const curr = [
      makeTextElement("label-1", { containerId: "node-1", text: "New Label" }),
    ];

    const result = detectEditedTextElements(prev, curr);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("label-1");
  });

  it("returns text elements with edge- containerId whose text changed", () => {
    const prev = [
      makeTextElement("edge-label-1", { containerId: "edge-1", text: "old" }),
    ];
    const curr = [
      makeTextElement("edge-label-1", { containerId: "edge-1", text: "new" }),
    ];

    const result = detectEditedTextElements(prev, curr);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("edge-label-1");
  });

  it("ignores text elements without managed containerId", () => {
    const prev = [
      makeTextElement("t1", { containerId: null, text: "Hello" }),
    ];
    const curr = [
      makeTextElement("t1", { containerId: null, text: "World" }),
    ];

    const result = detectEditedTextElements(prev, curr);
    expect(result).toHaveLength(0);
  });

  it("ignores text elements whose text did not change", () => {
    const prev = [
      makeTextElement("label-1", { containerId: "node-1", text: "Same" }),
    ];
    const curr = [
      makeTextElement("label-1", { containerId: "node-1", text: "Same" }),
    ];

    const result = detectEditedTextElements(prev, curr);
    expect(result).toHaveLength(0);
  });

  it("ignores non-text elements", () => {
    const prev = [makeNodeElement("1", { width: 160 })];
    const curr = [makeNodeElement("1", { width: 200 })];

    const result = detectEditedTextElements(prev, curr);
    expect(result).toHaveLength(0);
  });
});

describe("detectNewArrowElements", () => {
  it("returns new arrows with both bindings pointing to node- elements", () => {
    const prev: ExcalidrawElement[] = [];
    const curr = [
      makeArrowElement("arr1", {
        startBinding: { elementId: "node-a", focus: 0, gap: 1 },
        endBinding: { elementId: "node-b", focus: 0, gap: 1 },
      }),
    ];

    const result = detectNewArrowElements(prev, curr);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("arr1");
  });

  it("excludes arrows without startBinding", () => {
    const curr = [
      makeArrowElement("arr1", {
        startBinding: null,
        endBinding: { elementId: "node-b", focus: 0, gap: 1 },
      }),
    ];

    const result = detectNewArrowElements([], curr);
    expect(result).toHaveLength(0);
  });

  it("excludes arrows without endBinding", () => {
    const curr = [
      makeArrowElement("arr1", {
        startBinding: { elementId: "node-a", focus: 0, gap: 1 },
        endBinding: null,
      }),
    ];

    const result = detectNewArrowElements([], curr);
    expect(result).toHaveLength(0);
  });

  it("excludes arrows with bindings to non-node elements", () => {
    const curr = [
      makeArrowElement("arr1", {
        startBinding: { elementId: "random-shape", focus: 0, gap: 1 },
        endBinding: { elementId: "node-b", focus: 0, gap: 1 },
      }),
    ];

    const result = detectNewArrowElements([], curr);
    expect(result).toHaveLength(0);
  });

  it("excludes arrows already in previous", () => {
    const el = makeArrowElement("edge-1", {
      startBinding: { elementId: "node-a", focus: 0, gap: 1 },
      endBinding: { elementId: "node-b", focus: 0, gap: 1 },
    });
    const prev = [el];
    const curr = [el];

    const result = detectNewArrowElements(prev, curr);
    expect(result).toHaveLength(0);
  });

  it("excludes managed edge- arrows", () => {
    const curr = [
      makeArrowElement("edge-1", {
        startBinding: { elementId: "node-a", focus: 0, gap: 1 },
        endBinding: { elementId: "node-b", focus: 0, gap: 1 },
      }),
    ];

    const result = detectNewArrowElements([], curr);
    expect(result).toHaveLength(0);
  });
});