import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/index.js";

describe("Layout API", () => {
  let app: ReturnType<typeof createApp>;
  let boardId: string;

  beforeEach(async () => {
    app = createApp();
    const res = await request(app).post("/api/boards");
    boardId = res.body.id;
  });

  it("computes positions for un-pinned nodes", async () => {
    const nodeA = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "A", type: "rectangle" });
    const nodeB = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "B", type: "ellipse" });

    await request(app)
      .post(`/api/boards/${boardId}/edges`)
      .send({ sourceNodeId: nodeA.body.id, targetNodeId: nodeB.body.id });

    const layoutRes = await request(app)
      .post(`/api/boards/${boardId}/layout`)
      .expect(200);

    const layoutNodes = layoutRes.body.nodes;
    expect(layoutNodes).toHaveLength(2);

    for (const node of layoutNodes) {
      expect(node.position_x).not.toBeNull();
      expect(node.position_y).not.toBeNull();
    }
  });

  it("does not move pinned nodes during layout", async () => {
    const nodeA = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "A", type: "rectangle" });
    const nodeB = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "B", type: "rectangle" });

    await request(app)
      .patch(`/api/boards/${boardId}/nodes/${nodeA.body.id}/position`)
      .send({ x: 50, y: 100, pinned: true });

    await request(app)
      .post(`/api/boards/${boardId}/edges`)
      .send({ sourceNodeId: nodeA.body.id, targetNodeId: nodeB.body.id });

    const layoutRes = await request(app)
      .post(`/api/boards/${boardId}/layout`)
      .expect(200);

    const pinnedNode = layoutRes.body.nodes.find(
      (n: { id: string }) => n.id === nodeA.body.id
    );
    const unpinnedNode = layoutRes.body.nodes.find(
      (n: { id: string }) => n.id === nodeB.body.id
    );

    expect(pinnedNode.position_x).toBe(50);
    expect(pinnedNode.position_y).toBe(100);
    expect(pinnedNode.position_pinned).toBe(true);

    expect(unpinnedNode.position_x).not.toBeNull();
    expect(unpinnedNode.position_y).not.toBeNull();
  });

  it("returns 404 for nonexistent board", async () => {
    await request(app).post("/api/boards/nonexistent/layout").expect(404);
  });
});