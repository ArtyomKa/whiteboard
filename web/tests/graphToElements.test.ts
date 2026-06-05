import { describe, it, expect } from "vitest";
import { graphToElements } from "../src/graphToElements";
import type { BoardDetail, Node, Edge, Group } from "../src/types";

function makeBoard(overrides: Partial<BoardDetail> = {}): BoardDetail {
  return {
    id: "board-1",
    name: null,
    created_at: "2025-01-01T00:00:00Z",
    updated_at: "2025-01-01T00:00:00Z",
    nodes: [],
    edges: [],
    groups: [],
    ...overrides,
  };
}

function makeNode(overrides: Partial<Node> = {}): Node {
  return {
    id: "node-1",
    board_id: "board-1",
    label: "Server",
    type: "rectangle",
    position_x: 100,
    position_y: 200,
    position_pinned: false,
    created_at: "2025-01-01T00:00:00Z",
    updated_at: "2025-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("graphToElements", () => {
  it("creates a rectangle element from a node with type rectangle", () => {
    const node: Node = makeNode({ id: "n1", type: "rectangle", label: "Server" });
    const board = makeBoard({ nodes: [node] });

    const elements = graphToElements(board);

    const rect = elements.find((e) => e.id === "node-n1");
    expect(rect).toBeDefined();
    expect(rect!.type).toBe("rectangle");
    expect(rect!.x).toBe(100);
    expect(rect!.y).toBe(200);
    expect(rect!.width).toBe(160);
    expect(rect!.height).toBe(60);
  });

  it("creates a diamond element from a node with type diamond", () => {
    const node: Node = makeNode({ id: "n2", type: "diamond", label: "Decision" });
    const board = makeBoard({ nodes: [node] });

    const elements = graphToElements(board);

    const diamond = elements.find((e) => e.id === "node-n2");
    expect(diamond).toBeDefined();
    expect(diamond!.type).toBe("diamond");
    expect(diamond!.width).toBe(120);
    expect(diamond!.height).toBe(80);
  });

  it("creates an ellipse element from a node with type ellipse", () => {
    const node: Node = makeNode({ id: "n3", type: "ellipse", label: "Start" });
    const board = makeBoard({ nodes: [node] });

    const elements = graphToElements(board);

    const ellipse = elements.find((e) => e.id === "node-n3");
    expect(ellipse).toBeDefined();
    expect(ellipse!.type).toBe("ellipse");
    expect(ellipse!.width).toBe(160);
    expect(ellipse!.height).toBe(60);
  });

  it("creates a centered text label for each node", () => {
    const node: Node = makeNode({ id: "n1", type: "rectangle", label: "Server", position_x: 100, position_y: 200 });
    const board = makeBoard({ nodes: [node] });

    const elements = graphToElements(board);

    const label = elements.find((e) => e.id === "label-n1");
    expect(label).toBeDefined();
    expect(label!.type).toBe("text");
    expect((label as any).text).toBe("Server");
    expect((label as any).containerId).toBe("node-n1");
    expect((label as any).textAlign).toBe("center");
    expect((label as any).verticalAlign).toBe("middle");
  });

  it("creates an arrow element connecting two nodes with binding", () => {
    const nodeA: Node = makeNode({ id: "na", type: "rectangle", position_x: 0, position_y: 0 });
    const nodeB: Node = makeNode({ id: "nb", type: "rectangle", position_x: 300, position_y: 0 });
    const edge: Edge = { id: "e1", board_id: "board-1", source_node_id: "na", target_node_id: "nb", label: "calls", created_at: "", updated_at: "" };
    const board = makeBoard({ nodes: [nodeA, nodeB], edges: [edge] });

    const elements = graphToElements(board);

    const arrow = elements.find((e) => e.id === "edge-e1");
    expect(arrow).toBeDefined();
    expect(arrow!.type).toBe("arrow");
    expect((arrow as any).startBinding).toEqual({ elementId: "node-na", focus: 0, gap: 1 });
    expect((arrow as any).endBinding).toEqual({ elementId: "node-nb", focus: 0, gap: 1 });
    expect((arrow as any).endArrowhead).toBe("arrow");
  });

  it("creates a text label for edge with label", () => {
    const nodeA: Node = makeNode({ id: "na", type: "rectangle", position_x: 0, position_y: 0 });
    const nodeB: Node = makeNode({ id: "nb", type: "rectangle", position_x: 300, position_y: 0 });
    const edge: Edge = { id: "e1", board_id: "board-1", source_node_id: "na", target_node_id: "nb", label: "calls", created_at: "", updated_at: "" };
    const board = makeBoard({ nodes: [nodeA, nodeB], edges: [edge] });

    const elements = graphToElements(board);

    const edgeLabel = elements.find((e) => e.id === "edge-label-e1");
    expect(edgeLabel).toBeDefined();
    expect(edgeLabel!.type).toBe("text");
    expect((edgeLabel as any).text).toBe("calls");
    expect((edgeLabel as any).containerId).toBe("edge-e1");
  });

  it("creates an arrow without label text when edge label is null", () => {
    const nodeA: Node = makeNode({ id: "na", type: "rectangle", position_x: 0, position_y: 0 });
    const nodeB: Node = makeNode({ id: "nb", type: "rectangle", position_x: 300, position_y: 0 });
    const edge: Edge = { id: "e1", board_id: "board-1", source_node_id: "na", target_node_id: "nb", label: null, created_at: "", updated_at: "" };
    const board = makeBoard({ nodes: [nodeA, nodeB], edges: [edge] });

    const elements = graphToElements(board);

    const arrow = elements.find((e) => e.id === "edge-e1");
    expect(arrow).toBeDefined();
    const edgeLabel = elements.find((e) => e.id === "edge-label-e1");
    expect(edgeLabel).toBeUndefined();
  });

  it("creates a dashed group rectangle around member nodes with group name", () => {
    const node1: Node = makeNode({ id: "n1", type: "rectangle", position_x: 0, position_y: 0 });
    const node2: Node = makeNode({ id: "n2", type: "rectangle", position_x: 300, position_y: 0 });
    const group: Group = { id: "g1", board_id: "board-1", name: "Backend", created_at: "", updated_at: "", nodeIds: ["n1", "n2"] };
    const board = makeBoard({ nodes: [node1, node2], groups: [group] });

    const elements = graphToElements(board);

    const groupRect = elements.find((e) => e.id === "group-g1");
    expect(groupRect).toBeDefined();
    expect(groupRect!.type).toBe("rectangle");
    expect((groupRect as any).strokeStyle).toBe("dashed");
    expect((groupRect as any).backgroundColor).toBe("transparent");

    const groupLabel = elements.find((e) => e.id === "group-label-g1");
    expect(groupLabel).toBeDefined();
    expect(groupLabel!.type).toBe("text");
    expect((groupLabel as any).text).toBe("Backend");
  });

  it("computes group position and size from member nodes", () => {
    const node1: Node = makeNode({ id: "n1", type: "rectangle", position_x: 100, position_y: 200 });
    const node2: Node = makeNode({ id: "n2", type: "rectangle", position_x: 400, position_y: 100 });
    const group: Group = { id: "g1", board_id: "board-1", name: "Svc", created_at: "", updated_at: "", nodeIds: ["n1", "n2"] };
    const board = makeBoard({ nodes: [node1, node2], groups: [group] });

    const elements = graphToElements(board);

    const groupRect = elements.find((e) => e.id === "group-g1");
    expect(groupRect).toBeDefined();
    expect((groupRect as any).x).toBeLessThan(100);
    expect((groupRect as any).y).toBeLessThan(100);
    expect((groupRect as any).width).toBeGreaterThan(460);
    expect((groupRect as any).height).toBeGreaterThan(60);
  });

  it("uses default positions when node positions are null", () => {
    const node1: Node = makeNode({ id: "n0", position_x: null, position_y: null, type: "rectangle" });
    const node2: Node = makeNode({ id: "n1", position_x: null, position_y: null, type: "rectangle" });
    const board = makeBoard({ nodes: [node1, node2] });

    const elements = graphToElements(board);

    const elem0 = elements.find((e) => e.id === "node-n0");
    const elem1 = elements.find((e) => e.id === "node-n1");
    expect(elem0).toBeDefined();
    expect(elem1).toBeDefined();
    expect(elem0!.x).not.toBeNaN();
    expect(elem0!.y).not.toBeNaN();
  });

  it("staggered default positions give distinct coordinates to each node", () => {
    const nodes: Node[] = [
      makeNode({ id: "n0", position_x: null, position_y: null, type: "rectangle" }),
      makeNode({ id: "n1", position_x: null, position_y: null, type: "rectangle" }),
      makeNode({ id: "n2", position_x: null, position_y: null, type: "rectangle" }),
      makeNode({ id: "n3", position_x: null, position_y: null, type: "rectangle" }),
      makeNode({ id: "n4", position_x: null, position_y: null, type: "rectangle" }),
    ];
    const board = makeBoard({ nodes });

    const elements = graphToElements(board);
    const positions = nodes.map((n) => {
      const el = elements.find((e) => e.id === `node-${n.id}`)!;
      return { x: el.x, y: el.y };
    });

    expect(positions[0].x).not.toBe(positions[1].x);
    expect(positions[4].y).toBeGreaterThan(positions[0].y);
  });

  it("reconciles updated positions on subsequent calls", () => {
    const node: Node = makeNode({ id: "n1", type: "rectangle", position_x: 10, position_y: 20 });
    const board1 = makeBoard({ nodes: [node] });

    const elements1 = graphToElements(board1);
    const rect1 = elements1.find((e) => e.id === "node-n1")!;
    expect(rect1.x).toBe(10);
    expect(rect1.y).toBe(20);

    const movedNode = { ...node, position_x: 500, position_y: 600 };
    const board2 = makeBoard({ nodes: [movedNode] });

    const elements2 = graphToElements(board2);
    const rect2 = elements2.find((e) => e.id === "node-n1")!;
    expect(rect2.x).toBe(500);
    expect(rect2.y).toBe(600);
  });
});