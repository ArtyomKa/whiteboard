import { createApp, createDb } from "./api/src/index.js";

const db = createDb(false);
const app = createApp(db);

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

app.listen(PORT, () => {
  console.log(`Whiteboard API server running on http://localhost:${PORT}`);
});