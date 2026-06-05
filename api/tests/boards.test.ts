import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/index.js";

describe("Boards API", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp();
  });

  it("creates a board and retrieves it", async () => {
    const createRes = await request(app).post("/api/boards").expect(201);

    expect(createRes.body).toHaveProperty("id");
    expect(createRes.body).toHaveProperty("url");
    expect(createRes.body.url).toBe(
      `http://localhost:3000/board/${createRes.body.id}`
    );

    const getRes = await request(app)
      .get(`/api/boards/${createRes.body.id}`)
      .expect(200);

    expect(getRes.body).toMatchObject({
      id: createRes.body.id,
      name: null,
    });
    expect(getRes.body).toHaveProperty("nodes");
    expect(getRes.body).toHaveProperty("edges");
    expect(getRes.body).toHaveProperty("groups");
  });

  it("lists all boards", async () => {
    await request(app).post("/api/boards");
    await request(app).post("/api/boards");

    const res = await request(app).get("/api/boards").expect(200);

    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toHaveProperty("id");
  });

  it("saves an ephemeral board with a name", async () => {
    const createRes = await request(app).post("/api/boards").expect(201);
    const boardId = createRes.body.id;

    const saveRes = await request(app)
      .post(`/api/boards/${boardId}/save`)
      .send({ name: "My Architecture" })
      .expect(200);

    expect(saveRes.body.name).toBe("My Architecture");

    const getRes = await request(app)
      .get(`/api/boards/${boardId}`)
      .expect(200);
    expect(getRes.body.name).toBe("My Architecture");
  });

  it("deletes a board", async () => {
    const createRes = await request(app).post("/api/boards").expect(201);
    const boardId = createRes.body.id;

    await request(app).delete(`/api/boards/${boardId}`).expect(204);

    await request(app).get(`/api/boards/${boardId}`).expect(404);
  });

  it("returns 404 for nonexistent board", async () => {
    await request(app).get("/api/boards/nonexistent").expect(404);
  });
});