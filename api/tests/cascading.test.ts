import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/index.js";

describe("Cascading deletes", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp();
  });

  it("deletes edges when a node is deleted", async () => {
    const boardRes = await request(app).post("/api/boards");
    const boardId = boardRes.body.id;

    const nodeA = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "A", type: "rectangle" });
    const nodeB = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "B", type: "rectangle" });

    await request(app)
      .post(`/api/boards/${boardId}/edges`)
      .send({ sourceNodeId: nodeA.body.id, targetNodeId: nodeB.body.id });

    await request(app)
      .delete(`/api/boards/${boardId}/nodes/${nodeA.body.id}`)
      .expect(204);

    const board = await request(app).get(`/api/boards/${boardId}`);
    expect(board.body.edges).toHaveLength(0);
    expect(board.body.nodes).toHaveLength(1);
  });

  it("deletes nodes, edges, and groups when a board is deleted", async () => {
    const boardRes = await request(app).post("/api/boards");
    const boardId = boardRes.body.id;

    const nodeA = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "A", type: "rectangle" });
    const nodeB = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "B", type: "rectangle" });

    await request(app)
      .post(`/api/boards/${boardId}/edges`)
      .send({ sourceNodeId: nodeA.body.id, targetNodeId: nodeB.body.id, label: "calls" });

    await request(app)
      .post(`/api/boards/${boardId}/groups`)
      .send({ name: "Backend", nodeIds: [nodeA.body.id, nodeB.body.id] });

    await request(app).delete(`/api/boards/${boardId}`).expect(204);

    const boards = await request(app).get("/api/boards");
    expect(boards.body).toHaveLength(0);
  });
});