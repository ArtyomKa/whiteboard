import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/index.js";

async function createBoardWithNodes(app: ReturnType<typeof createApp>, labels: string[]) {
  const boardRes = await request(app).post("/api/boards");
  const boardId = boardRes.body.id;
  const nodeIds: string[] = [];
  for (const label of labels) {
    const nodeRes = await request(app)
      .post(`/api/boards/${boardId}/nodes`)
      .send({ label, type: "rectangle" });
    nodeIds.push(nodeRes.body.id);
  }
  return { boardId, nodeIds };
}

describe("Edges API", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp();
  });

  it("adds an edge between two nodes", async () => {
    const { boardId, nodeIds } = await createBoardWithNodes(app, ["A", "B"]);

    const res = await request(app)
      .post(`/api/boards/${boardId}/edges`)
      .send({ sourceNodeId: nodeIds[0], targetNodeId: nodeIds[1] })
      .expect(201);

    expect(res.body).toMatchObject({
      source_node_id: nodeIds[0],
      target_node_id: nodeIds[1],
      label: null,
    });
    expect(res.body).toHaveProperty("id");
  });

  it("adds an edge with a label", async () => {
    const { boardId, nodeIds } = await createBoardWithNodes(app, ["A", "B"]);

    const res = await request(app)
      .post(`/api/boards/${boardId}/edges`)
      .send({ sourceNodeId: nodeIds[0], targetNodeId: nodeIds[1], label: "calls" })
      .expect(201);

    expect(res.body.label).toBe("calls");
  });

  it("retrieves board with edges", async () => {
    const { boardId, nodeIds } = await createBoardWithNodes(app, ["A", "B"]);

    await request(app)
      .post(`/api/boards/${boardId}/edges`)
      .send({ sourceNodeId: nodeIds[0], targetNodeId: nodeIds[1] });

    const res = await request(app)
      .get(`/api/boards/${boardId}`)
      .expect(200);

    expect(res.body.edges).toHaveLength(1);
  });

  it("updates an edge label", async () => {
    const { boardId, nodeIds } = await createBoardWithNodes(app, ["A", "B"]);

    const edgeRes = await request(app)
      .post(`/api/boards/${boardId}/edges`)
      .send({ sourceNodeId: nodeIds[0], targetNodeId: nodeIds[1] });

    const edgeId = edgeRes.body.id;

    const res = await request(app)
      .patch(`/api/boards/${boardId}/edges/${edgeId}`)
      .send({ label: "depends on" })
      .expect(200);

    expect(res.body.label).toBe("depends on");
  });

  it("deletes an edge", async () => {
    const { boardId, nodeIds } = await createBoardWithNodes(app, ["A", "B"]);

    const edgeRes = await request(app)
      .post(`/api/boards/${boardId}/edges`)
      .send({ sourceNodeId: nodeIds[0], targetNodeId: nodeIds[1] });

    const edgeId = edgeRes.body.id;

    await request(app)
      .delete(`/api/boards/${boardId}/edges/${edgeId}`)
      .expect(204);

    const board = await request(app).get(`/api/boards/${boardId}`);
    expect(board.body.edges).toHaveLength(0);
  });

  it("returns 404 for edge on nonexistent board", async () => {
    await request(app)
      .post("/api/boards/nonexistent/edges")
      .send({ sourceNodeId: "x", targetNodeId: "y" })
      .expect(404);
  });
});