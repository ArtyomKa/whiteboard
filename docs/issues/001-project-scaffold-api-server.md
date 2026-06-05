# Issue 1: Project scaffold + full API server

## Parent

Root issue for Whiteboard v1 (see `docs/prd-whiteboard.md`).

## What to build

Set up the full project scaffold (TypeScript monorepo structure) and implement the Express API server with SQLite persistence. This includes the complete data model (Board, Node, Edge, Group, GroupNode tables), all REST endpoints for CRUD operations on boards, nodes, edges, and groups, and the auto-layout endpoint. The API server is the single source of truth — all state changes go through it.

After this slice, the API is fully functional and demoable via curl or any HTTP client. A client can create boards, add/remove/update nodes and edges, create groups, trigger auto-layout, and retrieve the full graph.

**Data model:**

- Board: id, name (nullable — null = ephemeral), created_at, updated_at
- Node: id, board_id (FK), label, type (rectangle|diamond|ellipse), position_x, position_y (nullable — null means auto-layout), position_pinned (boolean), created_at, updated_at
- Edge: id, board_id (FK), source_node_id (FK), target_node_id (FK), label (nullable), created_at, updated_at
- Group: id, board_id (FK), name, created_at, updated_at
- GroupNode: group_id (FK), node_id (FK)

**API endpoints:**

Board management:
- POST /api/boards → create board, returns { id, url }
- GET /api/boards → list all boards (ephemeral + saved)
- GET /api/boards/:id → get board with full graph (nodes, edges, groups)
- POST /api/boards/:id/save → save ephemeral board with a name
- DELETE /api/boards/:id → discard a board

Node operations:
- POST /api/boards/:id/nodes → add node
- PATCH /api/boards/:id/nodes/:nodeId → update node
- DELETE /api/boards/:id/nodes/:nodeId → remove node (cascades to edges)
- PATCH /api/boards/:id/nodes/:nodeId/position → update position

Edge operations:
- POST /api/boards/:id/edges → add edge
- DELETE /api/boards/:id/edges/:edgeId → remove edge
- PATCH /api/boards/:id/edges/:edgeId → update edge label

Group operations:
- POST /api/boards/:id/groups → create group
- DELETE /api/boards/:id/groups/:groupId → ungroup
- PATCH /api/boards/:id/groups/:groupId → update group

Auto-layout:
- POST /api/boards/:id/layout → re-run auto-layout for un-pinned nodes

**Auto-layout behavior:** When a node is created without positions, or when the layout endpoint is called, dagre/elkjs computes positions for all un-pinned nodes. Pinned nodes (position_pinned=true) are treated as fixed constraints and do not move.

**Cascading deletes:** Deleting a node removes all edges connected to it. Deleting a board removes all its nodes, edges, and groups.

## Acceptance criteria

- [ ] TypeScript project scaffold: package.json, tsconfig, Vite config for frontend, Express server entry point, directory structure (api/, mcp/, web/)
- [ ] SQLite database initialized with the full schema (Board, Node, Edge, Group, GroupNode tables)
- [ ] All board CRUD endpoints work (create, list, get with full graph, save, delete)
- [ ] All node CRUD endpoints work (add, update label/type, delete with cascade to edges, update position with pinning)
- [ ] All edge CRUD endpoints work (add with source/target, delete, update label)
- [ ] All group CRUD endpoints work (create with node membership, delete/ungroup, update)
- [ ] Auto-layout endpoint computes positions for un-pinned nodes using dagre/elkjs
- [ ] Pinned nodes are never moved by auto-layout
- [ ] Deleting a node cascades — removes all connected edges
- [ ] Deleting a board cascades — removes all nodes, edges, groups
- [ ] API integration tests covering all endpoints (using Vitest + Supertest + in-memory SQLite)
- [ ] Ephemeral boards (name=null) and saved boards (name set) both work correctly

## Blocked by

None — can start immediately.