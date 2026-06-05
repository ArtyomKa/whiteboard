# Issue 3: Frontend — board list + Excalidraw canvas rendering

## Parent

Root issue for Whiteboard v1 (see `docs/prd-whiteboard.md`).

## What to build

Build the React + Vite frontend that renders the graph model as an Excalidraw canvas. In this slice, the frontend is read-only — it displays nodes, edges, and groups that were created via the API or MCP tools, but the human cannot yet create or edit elements on the canvas.

This includes:
- **Board list page**: Shows all boards (ephemeral and saved). Each board shows its name (or "Untitled" for ephemeral), creation date, and a link to open it.
- **Board view page**: URL pattern `/board/:id`. Loads the board from the API and renders the full graph in an Excalidraw canvas.
- **Constrained Excalidraw toolbar**: Only rectangle, diamond, ellipse, arrow, text, and eraser tools available. No freehand drawing, no image embeds.
- **Graph-to-Excalidraw mapping**: Nodes map to Excalidraw shapes (rectangle, diamond, or ellipse based on node type) with the node's label as text. Edges map to Excalidraw arrows connecting the source and target node shapes. Groups map to Excalidraw containers/frames.
- **Polling**: The frontend polls `GET /api/boards/:id` every 2 seconds. When the graph changes (new/removed nodes or edges), the canvas re-renders to match the updated graph model. Excalidraw elements are added, updated, or removed to reconcile with the DB state.

## Acceptance criteria

- [ ] React + Vite project set up with TypeScript
- [ ] Excalidraw integrated as a React component with constrained toolbar
- [ ] Board list page displays all boards from GET /api/boards
- [ ] Board view page at /board/:id loads and renders the full graph
- [ ] Nodes render as the correct shape type (rectangle, diamond, ellipse) with labels
- [ ] Edges render as arrows connecting source and target nodes with labels
- [ ] Groups render as visual containers around their member nodes
- [ ] Polling every 2 seconds updates the canvas when the graph changes in the DB
- [ ] New nodes/edges added by the LLM (via API) appear on the canvas after the next poll
- [ ] Constrained toolbar hides freehand, image, and other unnecessary Excalidraw tools

## Blocked by

- Issue 1 (Project scaffold + full API server)