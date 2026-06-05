import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/index.js";

describe("Nodes API", () => {
  let app: ReturnType<typeof createApp>;
  let boardId: string;

  beforeEach(async () => {
    app = createApp();
    const res = await request(app).post("/api/boards");
    boardId = res.body.id;
  });

  it("adds a node to a board", async () => {
    const res = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "API Server", type: "rectangle" })
      .expect(201);

    expect(res.body).toMatchObject({
      label: "API Server",
      type: "rectangle",
      position_x: null,
      position_y: null,
      position_pinned: false,
    });
    expect(res.body).toHaveProperty("id");
  });

  it("retrieves board with nodes", async () => {
    await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "API Server", type: "rectangle" });

    await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "Database", type: "ellipse" });

    const res = await request(app)
      .get(`/api/boards/${boardId}`)
      .expect(200);

    expect(res.body.nodes).toHaveLength(2);
    expect(res.body.nodes[0].label).toBe("API Server");
    expect(res.body.nodes[1].label).toBe("Database");
  });

  it("updates a node label and type", async () => {
    const createRes = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "Old Label", type: "rectangle" });

    const nodeId = createRes.body.id;

    const res = await request(app)
      .patch(`/api/boards/${boardId}/nodes/${nodeId}`)
      .send({ label: "New Label", type: "diamond" })
      .expect(200);

    expect(res.body.label).toBe("New Label");
    expect(res.body.type).toBe("diamond");
  });

  it("updates node position", async () => {
    const createRes = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "Node", type: "rectangle" });

    const nodeId = createRes.body.id;

    const res = await request(app)
      .patch(`/api/boards/${boardId}/nodes/${nodeId}/position`)
      .send({ x: 100, y: 200, pinned: true })
      .expect(200);

    expect(res.body.position_x).toBe(100);
    expect(res.body.position_y).toBe(200);
    expect(res.body.position_pinned).toBe(true);
  });

  it("deletes a node", async () => {
    const createRes = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "Node", type: "rectangle" });

    const nodeId = createRes.body.id;

    await request(app)
      .delete(`/api/boards/${boardId}/nodes/${nodeId}`)
      .expect(204);

    const board = await request(app).get(`/api/boards/${boardId}`);
    expect(board.body.nodes).toHaveLength(0);
  });

  it("returns 404 for node on nonexistent board", async () => {
    await request(app)
      .post("/api/boards/nonexistent/nodes")
      .send({ label: "X", type: "rectangle" })
      .expect(404);
  });

  it("returns 400 for invalid node type", async () => {
    await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label: "X", type: "hexagon" })
      .expect(400);
  });
});