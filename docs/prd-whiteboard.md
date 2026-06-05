# PRD: Whiteboard — Shared LLM+Human Architecture Canvas

## Problem Statement

Software engineers communicating with LLM coding agents lack a visual, collaborative medium for expressing high-level design concepts. Architecture diagrams, service boundaries, data flows, and other spatial relationships are difficult to convey in text alone. While engineers talking to each other naturally reach for a whiteboard, no equivalent tool exists for the human-LLM pairing. Existing LLM diagram tools (like excalidraw-diagram-skill) are one-way fire-and-forget pipelines: the LLM generates a static diagram file. There is no shared, mutable canvas where both the human and the LLM can draw, read, and respond to each other's changes.

## Solution

A web application that provides a shared whiteboard where both a human software engineer and an LLM coding agent can draw architecture diagrams collaboratively. The whiteboard uses a directed graph model (nodes and edges) as its semantic layer, rendered via Excalidraw. The LLM manipulates the graph through MCP tools (add_node, add_edge, get_graph, etc.) without reasoning about pixel coordinates. The human draws on a constrained Excalidraw canvas where shapes map to graph elements. Both parties can create, modify, and read the board. Sync is turn-based: the LLM reads the graph at the start of each turn, and the human prompts the LLM when they want a response. A local server serves the web UI and REST API; an MCP server exposes tools to coding agents.

## User Stories

### Board Lifecycle

1. As a human, I want to create a new whiteboard from my browser, so that I can start a fresh architecture discussion.
2. As a human, I want to see a list of all my whiteboards (ephemeral and saved), so that I can resume previous sessions.
3. As a human, I want to save an ephemeral whiteboard with a human-readable name, so that I can find it later.
4. As a human, I want to discard a whiteboard I no longer need, so that my board list stays clean.
5. As an LLM agent, I want to create a new whiteboard via MCP tool, so that I can start a visual discussion with the human.
6. As an LLM agent, I want to list all whiteboards via MCP tool, so that I can find and resume a specific board.
7. As an LLM agent, I want to save a whiteboard with a name via MCP tool, so that the human can reference it later.
8. As a human, I want to open a whiteboard by its URL, so that I can see the canvas directly.
9. As an LLM agent, I want to receive a localhost URL when creating a whiteboard, so that I can share it with the human.

### Node Operations

10. As an LLM agent, I want to add a named node to the graph, so that I can represent a service, component, or concept.
11. As an LLM agent, I want to specify a node type (rectangle, diamond, ellipse), so that the shape conveys semantic meaning.
12. As an LLM agent, I want to remove a node from the graph, so that I can simplify or correct the diagram.
13. As an LLM agent, I want to update a node's label, so that I can rename an element.
14. As an LLM agent, I want to update a node's type, so that I can change its visual representation.
15. As a human, I want to add a node via the canvas UI, so that I can contribute my own ideas to the diagram.
16. As a human, I want to rename a node by editing its text on the canvas, so that I can refine labels.
17. As a human, I want to delete a node from the canvas, so that I can remove elements I don't need.

### Edge Operations

18. As an LLM agent, I want to add a directed edge between two nodes, so that I can express a dependency or data flow.
19. As an LLM agent, I want to label an edge, so that I can describe the relationship.
20. As an LLM agent, I want to remove an edge, so that I can correct connections.
21. As a human, I want to add an edge by connecting two nodes on the canvas, so that I can express relationships visually.
22. As a human, I want to label an edge by editing its text, so that I can describe the relationship.
23. As a human, I want to delete an edge from the canvas, so that I can remove connections I don't need.

### Graph Reading

24. As an LLM agent, I want to get the full graph (all nodes, edges, groups), so that I can reason about the current architecture.
25. As an LLM agent, I want to see node labels, types, and connection structure, so that I can understand what's on the board.
26. As a human, I want to see the full graph rendered as an interactive diagram, so that I can visually understand the architecture.

### Grouping

27. As an LLM agent, I want to group nodes into a named boundary, so that I can express service boundaries or domains.
28. As an LLM agent, I want to ungroup a group, so that I can dissolve a boundary that's no longer relevant.
29. As a human, I want to see groups rendered as visual containers on the canvas, so that I can understand architectural boundaries.

### Auto-layout

30. As an LLM agent, I want nodes to be automatically positioned after I add them, so that I never need to reason about coordinates.
31. As a human, I want to rearrange nodes by dragging them, so that I can organize the diagram to my liking.
32. As a human, I want my manual rearrangements to be preserved when the LLM adds new nodes, so that my layout isn't overwritten.
33. As an LLM agent, I want new nodes to auto-layout around existing manually-positioned nodes, so that the diagram stays readable.

### Sync and Collaboration

34. As a human, I want to see LLM changes appear on the canvas after a brief delay, so that I can follow the agent's reasoning visually.
35. As an LLM agent, I want to see changes the human made on the canvas when I call get_graph(), so that I can respond to their edits.
36. As a human, I want to prompt the LLM by saying "look at the board" in my coding agent, so that the LLM reads and responds to my visual input.
37. As a human, I want the LLM's response to immediately reflect on the whiteboard, so that I can see what the agent is suggesting.

### Board Session Management

38. As a human, I want each conversation with my coding agent to get its own whiteboard, so that different discussions don't collide.
39. As a human, I want to switch between boards, so that I can work on multiple architecture discussions.
40. As an LLM agent, I want to set a specific board as the active board for my operations, so that I operate on the right canvas.

## Implementation Decisions

### Architecture

- **Three-process architecture**: (1) Frontend (React + Vite), (2) API server (Express), (3) MCP server (runs as subprocess of the coding agent). The API server is the single source of truth. The MCP server is a thin client that translates MCP tool calls into REST API calls. The frontend is another client of the same REST API.
- **Single REST API**: All state changes go through one REST API. No WebSocket in v1. The frontend polls `GET /api/boards/:id` to see LLM changes. The MCP server calls REST endpoints to make LLM changes.
- **Graph model as the truth**: The SQLite database stores the canonical graph (nodes, edges, groups, positions). Excalidraw is a rendering layer. Every canvas interaction creates or updates a graph element in the DB via the REST API, then the canvas re-renders from the graph model.

### Data Model

- **Board**: id, name (nullable — null means ephemeral), created_at, updated_at
- **Node**: id, board_id (FK), label, type (rectangle|diamond|ellipse), position_x, position_y, position_pinned (boolean — true if human manually positioned), created_at, updated_at
- **Edge**: id, board_id (FK), source_node_id (FK), target_node_id (FK), label (nullable), created_at, updated_at
- **Group**: id, board_id (FK), name, created_at, updated_at
- **GroupNode**: group_id (FK), node_id (FK) — join table for group membership

### API Contract

Board management:
- `POST /api/boards` → create board, returns `{ id, url }`
- `GET /api/boards` → list all boards (ephemeral + saved)
- `GET /api/boards/:id` → get board with full graph (nodes, edges, groups)
- `POST /api/boards/:id/save` → save ephemeral board with a name
- `DELETE /api/boards/:id` → discard a board

Node operations:
- `POST /api/boards/:id/nodes` → add node (body: `{ label, type }`)
- `PATCH /api/boards/:id/nodes/:nodeId` → update node (body: `{ label?, type? }`)
- `DELETE /api/boards/:id/nodes/:nodeId` → remove node (cascades to edges)
- `PATCH /api/boards/:id/nodes/:nodeId/position` → update position (body: `{ x, y, pinned }`)

Edge operations:
- `POST /api/boards/:id/edges` → add edge (body: `{ sourceNodeId, targetNodeId, label? }`)
- `DELETE /api/boards/:id/edges/:edgeId` → remove edge
- `PATCH /api/boards/:id/edges/:edgeId` → update edge label

Group operations:
- `POST /api/boards/:id/groups` → create group (body: `{ name, nodeIds }`)
- `DELETE /api/boards/:id/groups/:groupId` → ungroup
- `PATCH /api/boards/:id/groups/:groupId` → update group (body: `{ name?, nodeIds? }`)

Auto-layout:
- `POST /api/boards/:id/layout` → re-run auto-layout for un-pinned nodes

### MCP Tool Contract

The MCP server exposes these tools, each mapping 1:1 to a REST API call:
- `create_whiteboard()` → POST /api/boards
- `list_whiteboards()` → GET /api/boards
- `save_whiteboard(id, name)` → POST /api/boards/:id/save
- `open_whiteboard(id)` → sets active board ID in MCP server state; subsequent ops use this board
- `add_node(id, label, type)` → POST /api/boards/:id/nodes
- `remove_node(id)` → DELETE /api/boards/:id/nodes/:nodeId
- `update_node(id, label?, type?)` → PATCH /api/boards/:id/nodes/:nodeId
- `add_edge(from, to, label?)` → POST /api/boards/:id/edges
- `remove_edge(id)` → DELETE /api/boards/:id/edges/:edgeId
- `get_graph()` → GET /api/boards/:id
- `group_nodes(ids, label?)` → POST /api/boards/:id/groups
- `ungroup(id)` → DELETE /api/boards/:id/groups/:groupId

### Frontend Decisions

- **Constrained Excalidraw toolbar**: Only rectangle, diamond, ellipse, arrow, text, and eraser tools. No freehand drawing, no image embeds.
- **Custom UI buttons**: "Add Node" button creates a node via API with a default label, then renders it. "Add Edge" button enters edge-drawing mode (click source node, then target node).
- **Canvas-to-graph sync**: When a human creates an Excalidraw shape, the frontend immediately calls the REST API to create the corresponding graph node/edge. When the human drags a shape, the new position is saved via PATCH (with `pinned: true`).
- **Polling for LLM changes**: Frontend polls `GET /api/boards/:id` on an interval (e.g., every 2 seconds). When the graph changes (new/removed nodes/edges), the frontend reconciles the Excalidraw canvas with the updated graph model.
- **Auto-layout on load and on LLM changes**: When new nodes arrive without positions (or with auto-computed positions), dagre/elkjs computes layout. Pinned nodes stay in place; un-pinned nodes re-layout around them.

### Auto-layout Strategy

- New nodes added by the LLM get auto-computed positions via dagre/elkjs.
- Nodes that the human has manually dragged are marked `position_pinned = true` and are not moved by auto-layout.
- When auto-layout runs, pinned nodes are treated as fixed constraints; un-pinned nodes are positioned by the layout engine.
- The frontend can trigger a full re-layout via `POST /api/boards/:id/layout`, which re-computes positions for all un-pinned nodes.

### Reverse-Sync (Canvas → Graph)

- When the human draws a rectangle/diamond/ellipse on the Excalidraw canvas, the frontend detects the new element and calls `POST /api/boards/:id/nodes` to create a graph node.
- When the human draws an arrow connecting two existing nodes, the frontend detects the binding and calls `POST /api/boards/:id/edges`.
- When the human edits text inside a node, the frontend calls `PATCH /api/boards/:id/nodes/:nodeId` to update the label.
- When the human deletes a shape from the canvas, the frontend calls the corresponding DELETE endpoint.
- v1 uses explicit UI tools ("Add Node", "Add Edge") alongside constrained Excalidraw shape tools. Auto-detection of freeform drawings mapping to graph elements is out of scope for v1.

### Deployment

- Local server only. The API server runs on `localhost` (default port 3000 for API, 5173 for Vite dev server).
- The MCP server is configured in the coding agent's MCP config. It does not start the API server — that is run separately (or can be started manually).
- When `create_whiteboard()` is called, the MCP tool response includes the localhost URL for the human to open.

## Testing Decisions

### What Makes a Good Test

Tests should verify external behavior, not implementation details. A good test asserts that given an input (API call, MCP tool invocation), the system produces the expected output (graph state, API response) and side effects (database rows, canvas state). Tests should not assert internal function signatures, SQL query text, or Excalidraw element structure.

### Test Seams

**API layer (highest priority seam):** The REST API is the primary seam. All tests exercise the API endpoints directly. This covers the full stack: routing, validation, database writes, business logic. Tests should:
- Create a board via `POST /api/boards`, then retrieve it via `GET /api/boards/:id` and assert the graph is correct.
- Add nodes and edges via the API, assert they appear in `get_graph()`.
- Test cascading deletes (removing a node removes its edges).
- Test auto-layout: add nodes without positions, call layout, then assert positions are populated.
- Test the pinned/un-pinned position behavior.

**MCP layer:** A thinner set of integration tests that verify the MCP server correctly translates tool calls into REST API calls and returns well-structured responses. One test per MCP tool verifying the round-trip.

**Frontend integration (manual for v1):** The canvas-to-graph sync is verified manually. Automated browser testing can be added in v2.

### Prior Art

No prior art in this greenfield repo. Test structure should follow standard TypeScript patterns:
- Vitest for unit/integration tests
- Supertest or similar for API integration tests
- In-memory SQLite for test database (no test fixtures needed)

## Out of Scope

- **WebSocket real-time sync** — v1 uses polling. WebSocket support for instant co-drawing is a v2 goal.
- **Authentication/authorization** — local-only, single-user, no auth.
- **Multi-user collaboration** — v1 is one human + one LLM agent per board. No concurrent human users.
- **Freeform drawing / annotations** — v1 constrains creation to graph elements. Freeform annotations on a separate layer are v2.
- **Auto-detection of freeform drawings as graph elements** — v1 uses explicit UI tools for node/edge creation. Heuristic classification of arbitrary Excalidraw elements is v2.
- **LLM vision/rendering** — Rendering the canvas to an image and passing it to the LLM for visual understanding is v2.
- **Cloud/hosted deployment** — v1 runs on localhost only.
- **Export to Mermaid/dot/other formats** — v1 is whiteboard-only. Export is v2.
- **Version history / undo** — No revision tracking in v1.
- **Mobile-responsive UI** — v1 targets desktop browsers.

## Further Notes

- The project name "Whiteboard" refers to the entire system: web app + API server + MCP server.
- The term "Board" is preferred over "Canvas" in domain language. The canvas is the visual rendering; the board is the session/data.
- The MCP server does not start or manage the API server process. They are independent processes. The MCP server config includes the API server URL (default: `http://localhost:3000`).
- The primary risk in implementation is the bidirectional sync between Excalidraw's internal state and the graph model. Excalidraw manages its own element array and re-renders from it. The frontend must carefully reconcile the Excalidraw state with the graph model on each poll cycle — adding/updating/removing Excalidraw elements to match the graph state without clobbering human edits in progress.
- Position pinning is critical for coexistence between auto-layout and manual positioning. The system must never overwrite a human's drag position with an auto-layout position.