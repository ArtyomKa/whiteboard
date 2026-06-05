# Whiteboard

A shared digital canvas where humans and LLM agents collaboratively draw architecture diagrams. Uses a directed graph model (nodes, edges, groups) rendered via Excalidraw. The LLM manipulates the graph through MCP tools; the human draws on a constrained Excalidraw canvas. Both parties can create, modify, and read the board.

## Quick Start

```bash
# Install dependencies
npm install
cd web && npm install && cd ..

# Start both API server and web UI (development)
npm run dev

# Or start individually
npm run dev:api   # API server on :3000
npm run dev:web   # Vite dev server on :5173

# Production
npm run build --prefix web
npm start         # API server on :3000, serves built web assets
```

The development Vite server proxies `/api` requests to the API server automatically.

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌────────────┐
│  Browser UI  │────▶│  REST API     │◀────│  MCP Server │
│  (React +    │     │  (Express +   │     │  (Stdio)    │
│   Excalidraw)│     │   SQLite)     │     │             │
└─────────────┘     └──────────────┘     └────────────┘
```

- **REST API** (`api/src/`) — Express server with SQLite persistence. All state changes go through this interface.
- **Web UI** (`web/src/`) — React + Excalidraw frontend. Polls the API every 2 seconds for changes.
- **MCP Server** (`mcp/src/`) — Model Context Protocol server exposing tools (create_whiteboard, add_node, get_graph, etc.) to coding agents.

## MCP Server Configuration

### opencode

Add to your `opencode.json` or `~/.config/opencode/opencode.json`:

```json
{
  "mcp": {
    "whiteboard": {
      "command": "npx",
      "args": ["tsx", "mcp/src/index.ts"],
      "env": {
        "WHITEBOARD_API_URL": "http://localhost:3000"
      }
    }
  }
}
```

### Claude Code

Add to your Claude Code MCP settings (`~/.claude/mcp.json` or project `.mcp.json`):

```json
{
  "mcpServers": {
    "whiteboard": {
      "command": "npx",
      "args": ["tsx", "mcp/src/index.ts"],
      "env": {
        "WHITEBOARD_API_URL": "http://localhost:3000"
      }
    }
  }
}
```

### MCP Tools Available

| Tool | Description |
|------|-------------|
| `create_whiteboard` | Create a new board |
| `list_whiteboards` | List all boards |
| `save_whiteboard` | Save a board with a name |
| `open_whiteboard` | Open a board by ID |
| `add_node` | Add a node |
| `remove_node` | Remove a node |
| `update_node` | Update node label/type |
| `add_edge` | Add a directed edge |
| `remove_edge` | Remove an edge |
| `get_graph` | Get the full graph |
| `group_nodes` | Group nodes |
| `ungroup` | Remove a group |

## Tech Stack

- TypeScript (single language across all packages)
- React + Vite (frontend)
- Express (API server)
- SQLite via better-sqlite3
- Excalidraw (canvas rendering)
- dagre (auto-layout)
- MCP SDK (agent integration)