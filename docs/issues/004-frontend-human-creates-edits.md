# Issue 4: Frontend — human creates and edits on canvas

## Parent

Root issue for Whiteboard v1 (see `docs/prd-whiteboard.md`).

## What to build

Add bidirectional sync from the Excalidraw canvas to the graph model. After this slice, a human can create nodes and edges on the canvas, rename them, rearrange them by dragging, and delete them — and all changes persist to the database via the REST API and are visible to the LLM on the next get_graph() call.

This includes:
- **Add Node button**: A toolbar button that creates a new node with a default label (e.g., "Untitled") via POST /api/boards/:id/nodes. The node appears on the canvas at a default position.
- **Add Edge button**: A toolbar button that enters edge-drawing mode. The user clicks a source node, then a target node, and an edge is created via POST /api/boards/:id/edges.
- **Node creation via shape tools**: When the user draws a rectangle, diamond, or ellipse on the Excalidraw canvas, the frontend detects the new shape and creates a corresponding graph node via the API.
- **Arrow creation detection**: When the user draws an arrow between two nodes on the canvas, the frontend detects the binding and creates an edge via POST /api/boards/:id/edges.
- **Label editing**: When the user double-clicks text inside a node or edge label, the frontend detects the edit and calls PATCH to update the label.
- **Drag repositioning**: When the user drags a node to a new position, the frontend saves the new coordinates via PATCH /api/boards/:id/nodes/:nodeId/position with pinned=true so auto-layout won't overwrite manual positions.
- **Deletion**: When the user deletes a shape or arrow from the canvas, the frontend calls the corresponding DELETE endpoint. Deleting a node cascades to its edges.

## Acceptance criteria

- [ ] "Add Node" button creates a node via API and renders it on the canvas
- [ ] "Add Edge" button enables click-source-then-click-target mode, creates an edge via API
- [ ] Drawing a rectangle/diamond/ellipse on the canvas creates a graph node via the API
- [ ] Drawing an arrow between two nodes on the canvas creates a graph edge via the API
- [ ] Editing text inside a node updates the node label via PATCH
- [ ] Dragging a node saves its new position with pinned=true via PATCH
- [ ] Pinned nodes keep their positions across polling cycles and auto-layout runs
- [ ] Deleting a node on the canvas calls DELETE and cascades to connected edges
- [ ] Deleting an edge on the canvas calls DELETE on the corresponding edge
- [ ] After any human edit, get_graph() returns the updated state visible to the LLM
- [ ] Reconciliation: polling updates from the LLM don't overwrite human edits in progress

## Blocked by

- Issue 3 (Frontend — board list + Excalidraw canvas rendering)