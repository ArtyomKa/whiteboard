import { createApp, createDb } from "./api/src/index.js";
import express from "express";
import path from "path";

const db = createDb(false);
const app = createApp(db);

app.use(express.static(path.join(import.meta.dirname, "web/dist")));
app.get("*", (_req, res) => {
  res.sendFile(path.join(import.meta.dirname, "web/dist/index.html"));
});

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

app.listen(PORT, () => {
  console.log(`Whiteboard server running on http://localhost:${PORT}`);
});