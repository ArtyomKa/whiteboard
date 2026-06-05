import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createApp, createDb } from "../../api/src/index.js";
import type { Server } from "http";
import { createTools, type ToolContext } from "../src/tools.js";

let server: Server;
let baseUrl: string;
let ctx: ToolContext;

beforeAll(async () => {
  const app = createApp(createDb(true));
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve());
  });
  const addr = server.address() as { port: number };
  baseUrl = `http://localhost:${addr.port}`;
  ctx = { apiUrl: baseUrl, activeBoardId: null };
});

afterAll(() => {
  server.close();
});

describe("create_whiteboard", () => {
  it("creates a new board and returns id and url", async () => {
    const result = await createTools(ctx).create_whiteboard({});
    expect(result.id).toBeDefined();
    expect(result.url).toBeDefined();
    expect(result.url).toContain(result.id);
  });
});

describe("open_whiteboard", () => {
  it("sets the active board id", async () => {
    const created = await createTools(ctx).create_whiteboard({});
    const tools = createTools(ctx);
    const result = await tools.open_whiteboard({ id: created.id as string });
    expect(ctx.activeBoardId).toBe(created.id);
    expect(result.id).toBe(created.id);
  });
});

describe("list_whiteboards", () => {
  it("returns list of boards", async () => {
    await createTools(ctx).create_whiteboard({});
    const result = await createTools(ctx).list_whiteboards({});
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThanOrEqual(1);
  });
});

describe("save_whiteboard", () => {
  it("saves a board with a name", async () => {
    const created = await createTools(ctx).create_whiteboard({});
    const result = await createTools(ctx).save_whiteboard({
      id: created.id as string,
      name: "My Board",
    });
    expect((result as Record<string, unknown>).name).toBe("My Board");
  });
});

describe("add_node", () => {
  it("adds a node to the active board", async () => {
    const created = await createTools(ctx).create_whiteboard({});
    ctx.activeBoardId = created.id as string;
    const result = await createTools(ctx).add_node({
      id: "add-node-1",
      label: "Service A",
      type: "rectangle",
    });
    expect((result as Record<string, unknown>).label).toBe("Service A");
    expect((result as Record<string, unknown>).type).toBe("rectangle");
  });

  it("fails when no active board", async () => {
    ctx.activeBoardId = null;
    await expect(
      createTools(ctx).add_node({ id: "add-node-no-board", label: "Service A", type: "rectangle" })
    ).rejects.toThrow("No active board");
  });
});

describe("remove_node", () => {
  it("removes a node from the active board", async () => {
    const created = await createTools(ctx).create_whiteboard({});
    ctx.activeBoardId = created.id as string;
    await createTools(ctx).add_node({ id: "remove-node-1", label: "Service A", type: "rectangle" });
    const result = await createTools(ctx).remove_node({ id: "remove-node-1" });
    expect(result).toBeNull();
  });

  it("fails when no active board", async () => {
    ctx.activeBoardId = null;
    await expect(
      createTools(ctx).remove_node({ id: "remove-node-no-board" })
    ).rejects.toThrow("No active board");
  });
});

describe("update_node", () => {
  it("updates a node label and type", async () => {
    const created = await createTools(ctx).create_whiteboard({});
    ctx.activeBoardId = created.id as string;
    await createTools(ctx).add_node({ id: "update-node-1", label: "Service A", type: "rectangle" });
    const result = await createTools(ctx).update_node({
      id: "update-node-1",
      label: "Service B",
      type: "diamond",
    });
    expect((result as Record<string, unknown>).label).toBe("Service B");
    expect((result as Record<string, unknown>).type).toBe("diamond");
  });

  it("fails when no active board", async () => {
    ctx.activeBoardId = null;
    await expect(
      createTools(ctx).update_node({ id: "update-node-no-board", label: "B" })
    ).rejects.toThrow("No active board");
  });
});

describe("add_edge", () => {
  it("adds an edge between two nodes", async () => {
    const created = await createTools(ctx).create_whiteboard({});
    ctx.activeBoardId = created.id as string;
    await createTools(ctx).add_node({ id: "edge-src-1", label: "A", type: "rectangle" });
    await createTools(ctx).add_node({ id: "edge-dst-1", label: "B", type: "rectangle" });
    const result = await createTools(ctx).add_edge({
      from: "edge-src-1",
      to: "edge-dst-1",
      label: "depends on",
    });
    expect((result as Record<string, unknown>).source_node_id).toBe("edge-src-1");
    expect((result as Record<string, unknown>).target_node_id).toBe("edge-dst-1");
    expect((result as Record<string, unknown>).label).toBe("depends on");
  });

  it("fails when no active board", async () => {
    ctx.activeBoardId = null;
    await expect(
      createTools(ctx).add_edge({ from: "a", to: "b" })
    ).rejects.toThrow("No active board");
  });
});

describe("remove_edge", () => {
  it("removes an edge from the active board", async () => {
    const created = await createTools(ctx).create_whiteboard({});
    ctx.activeBoardId = created.id as string;
    await createTools(ctx).add_node({ id: "re-src-1", label: "A", type: "rectangle" });
    await createTools(ctx).add_node({ id: "re-dst-1", label: "B", type: "rectangle" });
    const edge = await createTools(ctx).add_edge({ from: "re-src-1", to: "re-dst-1" });
    const result = await createTools(ctx).remove_edge({ id: (edge as Record<string, unknown>).id as string });
    expect(result).toBeNull();
  });

  it("fails when no active board", async () => {
    ctx.activeBoardId = null;
    await expect(
      createTools(ctx).remove_edge({ id: "some-id" })
    ).rejects.toThrow("No active board");
  });
});

describe("get_graph", () => {
  it("returns the full graph for the active board", async () => {
    const created = await createTools(ctx).create_whiteboard({});
    ctx.activeBoardId = created.id as string;
    await createTools(ctx).add_node({ id: "graph-n1", label: "A", type: "rectangle" });
    const result = await createTools(ctx).get_graph({});
    const graph = result as Record<string, unknown>;
    expect(graph.nodes).toBeDefined();
    expect(graph.edges).toBeDefined();
    expect(graph.groups).toBeDefined();
    expect(Array.isArray(graph.nodes)).toBe(true);
  });

  it("fails when no active board", async () => {
    ctx.activeBoardId = null;
    await expect(
      createTools(ctx).get_graph({})
    ).rejects.toThrow("No active board");
  });
});

describe("group_nodes", () => {
  it("groups nodes into a named group", async () => {
    const created = await createTools(ctx).create_whiteboard({});
    ctx.activeBoardId = created.id as string;
    await createTools(ctx).add_node({ id: "grp-a", label: "A", type: "rectangle" });
    await createTools(ctx).add_node({ id: "grp-b", label: "B", type: "rectangle" });
    const result = await createTools(ctx).group_nodes({
      ids: ["grp-a", "grp-b"],
      label: "Backend",
    });
    expect((result as Record<string, unknown>).name).toBe("Backend");
    expect((result as Record<string, unknown>).nodeIds).toEqual(["grp-a", "grp-b"]);
  });

  it("fails when no active board", async () => {
    ctx.activeBoardId = null;
    await expect(
      createTools(ctx).group_nodes({ ids: ["a"] })
    ).rejects.toThrow("No active board");
  });
});

describe("ungroup", () => {
  it("removes a group", async () => {
    const created = await createTools(ctx).create_whiteboard({});
    ctx.activeBoardId = created.id as string;
    await createTools(ctx).add_node({ id: "ug-a", label: "A", type: "rectangle" });
    const group = await createTools(ctx).group_nodes({ ids: ["ug-a"], label: "G" });
    const result = await createTools(ctx).ungroup({ id: (group as Record<string, unknown>).id as string });
    expect(result).toBeNull();
  });

  it("fails when no active board", async () => {
    ctx.activeBoardId = null;
    await expect(
      createTools(ctx).ungroup({ id: "some-id" })
    ).rejects.toThrow("No active board");
  });
});

describe("error handling", () => {
  it("returns connection error when API server is unreachable", async () => {
    const badCtx: ToolContext = { apiUrl: "http://localhost:1", activeBoardId: null };
    await expect(
      createTools(badCtx).create_whiteboard({})
    ).rejects.toThrow();
  });
});