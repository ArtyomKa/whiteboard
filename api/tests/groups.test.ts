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

describe("Groups API", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp();
  });

  it("creates a group with nodes", async () => {
    const { boardId, nodeIds } = await createBoardWithNodes(app, ["A", "B"]);

    const res = await request(app)
      .post(`/api/boards/${boardId}/groups`)
      .send({ name: "Backend", nodeIds })
      .expect(201);

    expect(res.body).toMatchObject({
      name: "Backend",
      nodeIds,
    });
    expect(res.body).toHaveProperty("id");
  });

  it("retrieves board with groups", async () => {
    const { boardId, nodeIds } = await createBoardWithNodes(app, ["A", "B"]);

    await request(app)
      .post(`/api/boards/${boardId}/groups`)
      .send({ name: "Backend", nodeIds });

    const res = await request(app)
      .get(`/api/boards/${boardId}`)
      .expect(200);

    expect(res.body.groups).toHaveLength(1);
    expect(res.body.groups[0].name).toBe("Backend");
    expect(res.body.groups[0].nodeIds).toHaveLength(2);
  });

  it("updates a group name", async () => {
    const { boardId, nodeIds } = await createBoardWithNodes(app, ["A"]);

    const groupRes = await request(app)
      .post(`/api/boards/${boardId}/groups`)
      .send({ name: "Old Name", nodeIds });

    const groupId = groupRes.body.id;

    const res = await request(app)
      .patch(`/api/boards/${boardId}/groups/${groupId}`)
      .send({ name: "New Name" })
      .expect(200);

    expect(res.body.name).toBe("New Name");
  });

  it("updates group node membership", async () => {
    const { boardId, nodeIds } = await createBoardWithNodes(app, ["A", "B", "C"]);

    const groupRes = await request(app)
      .post(`/api/boards/${boardId}/groups`)
      .send({ name: "Group", nodeIds: [nodeIds[0], nodeIds[1]] });

    const groupId = groupRes.body.id;

    const res = await request(app)
      .patch(`/api/boards/${boardId}/groups/${groupId}`)
      .send({ nodeIds: [nodeIds[1], nodeIds[2]] })
      .expect(200);

    expect(res.body.nodeIds).toHaveLength(2);
    expect(res.body.nodeIds).toContain(nodeIds[2]);
    expect(res.body.nodeIds).not.toContain(nodeIds[0]);
  });

  it("deletes a group (ungroup)", async () => {
    const { boardId, nodeIds } = await createBoardWithNodes(app, ["A"]);

    const groupRes = await request(app)
      .post(`/api/boards/${boardId}/groups`)
      .send({ name: "Group", nodeIds });

    const groupId = groupRes.body.id;

    await request(app)
      .delete(`/api/boards/${boardId}/groups/${groupId}`)
      .expect(204);

    const board = await request(app).get(`/api/boards/${boardId}`);
    expect(board.body.groups).toHaveLength(0);
  });

  it("returns 404 for group on nonexistent board", async () => {
    await request(app)
      .post("/api/boards/nonexistent/groups")
      .send({ name: "X", nodeIds: [] })
      .expect(404);
  });
});