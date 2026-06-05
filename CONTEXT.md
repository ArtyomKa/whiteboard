# Whiteboard - Domain Glossary

## Core Concepts

**Whiteboard** — A shared digital canvas where a human and an LLM agent collaboratively draw architecture diagrams. Not a freeform sketchpad; a structured tool for conveying high-level design.

**Board** — A single whiteboard session with a unique ID. Created ephemeral by default, can be saved with a human-readable name. Each conversation session gets its own board.

**Node** — A named entity in the directed graph model. Represents a service, component, concept, or any architectural element. Rendered as a shape (rectangle, diamond, ellipse) on the canvas. The LLM creates and modifies nodes; the human can also create them via constrained UI tools.

**Edge** — A directed connection between two nodes. Represents a dependency, data flow, or relationship. Rendered as an arrow on the canvas. Can carry a label.

**Group** — A clustering of nodes into a named boundary (e.g., "Backend Services"). Rendered as a container/region on the canvas.

**Graph** — The complete directed graph of a board: all nodes, edges, and groups. The LLM's mental model of the whiteboard content. This is what `get_graph()` returns.

**Auto-layout** — An automatic positioning engine (dagre/elkjs) that computes canvas coordinates for nodes. The LLM never specifies pixel coordinates; auto-layout handles placement. Humans can override by dragging.

**MCP Server** — The Model Context Protocol server that exposes whiteboard tools to coding agents (opencode, Claude Code, etc.). Translates MCP tool calls into REST API calls.

## Actors

**Human** — A software engineer using a coding agent. Interacts with the whiteboard through a browser-based Excalidraw UI.

**LLM Agent** — A coding agent (opencode, Claude Code, etc.) that interacts with the whiteboard through MCP tools.

## Interfaces

**REST API** — The backend HTTP API. Both the MCP server and the browser frontend call this API. All state changes go through this single interface.

**MCP Tools** — The set of tools (create_whiteboard, add_node, get_graph, etc.) exposed to LLM agents via the MCP protocol.

**Excalidraw Canvas** — The React-based frontend that renders the graph model as an interactive diagram. Constrained toolbar (no freehand drawing).

## Sync Model

**Turn-based** — The LLM reads the graph at the start of its turn, makes changes, and returns. The human edits the canvas, then prompts the LLM ("look at the board"). No real-time streaming; the browser polls for changes.

**Bidirectional** — Both the human and the LLM can create and modify nodes and edges. Changes from either side persist in SQLite and are visible to the other side on the next read/poll.

## Tech Stack

- **TypeScript** — Single language across frontend, API server, and MCP server
- **React + Vite** — Frontend framework and bundler
- **Express** — API server
- **SQLite** — Persistence (via better-sqlite3 or Drizzle ORM)
- **Excalidraw** — Canvas rendering component
- **dagre/elkjs** — Auto-layout engine
- **MCP SDK** — For exposing tools to coding agents