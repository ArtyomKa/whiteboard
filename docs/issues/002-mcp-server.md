# Issue 2: MCP server

## Parent

Root issue for Whiteboard v1 (see `docs/prd-whiteboard.md`).

## What to build

Implement the MCP (Model Context Protocol) server that exposes whiteboard tools to coding agents (opencode, Claude Code, etc.). The MCP server is a thin translation layer — each tool call maps 1:1 to a REST API call on the API server. The MCP server manages per-session state: the active board ID, which is set by `open_whiteboard(id)` and used by all subsequent graph operations.

The MCP server runs as a subprocess of the coding agent (stdio transport). On startup, it connects to the API server at a configurable URL (default: http://localhost:3000).

**MCP tools:**

Board management:
- create_whiteboard() → POST /api/boards → returns { id, url }
- list_whiteboards() → GET /api/boards → returns list of boards
- save_whiteboard(id, name) → POST /api/boards/:id/save → returns updated board
- open_whiteboard(id) → sets active board ID in MCP server state; subsequent ops use this board

Graph operations (on active board):
- add_node(id, label, type?) → POST /api/boards/:id/nodes
- remove_node(id) → DELETE /api/boards/:id/nodes/:nodeId
- update_node(id, label?, type?) → PATCH /api/boards/:id/nodes/:nodeId
- add_edge(from, to, label?) → POST /api/boards/:id/edges
- remove_edge(id) → DELETE /api/boards/:id/edges/:edgeId
- get_graph() → GET /api/boards/:id → returns full graph
- group_nodes(ids, label?) → POST /api/boards/:id/groups
- ungroup(id) → DELETE /api/boards/:id/groups/:groupId

**Error handling:** If the active board is not set, graph operations return an error prompting the user to call open_whiteboard or create_whiteboard first. If the API server is unreachable, return a clear connection error.

## Acceptance criteria

- [ ] MCP server implemented using @modelcontextprotocol/sdk with stdio transport
- [ ] All 12 MCP tools are registered and callable
- [ ] Each tool correctly translates its arguments to the corresponding REST API call
- [ ] create_whiteboard returns the localhost URL in its response
- [ ] open_whiteboard sets the active board; all subsequent graph operations use it
- [ ] Graph operations fail with a clear error if no active board is set
- [ ] MCP server config includes the API server URL (default: http://localhost:3000)
- [ ] Integration tests (one per tool) verify the round-trip: MCP tool call → REST API → DB → response

## Blocked by

- Issue 1 (Project scaffold + full API server)