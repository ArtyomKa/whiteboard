# Issue 5: Auto-layout + LLM changes visible + board lifecycle UX

## Parent

Root issue for Whiteboard v1 (see `docs/prd-whiteboard.md`).

## What to build

Tie everything together for a complete end-to-end workflow. After this slice, a human and an LLM can collaborate on a whiteboard: the LLM creates boards and modifies the graph via MCP tools, the human sees changes on the canvas, makes their own edits, and the LLM reads those edits on its next turn.

This includes:
- **Auto-layout on the frontend**: When nodes arrive from the API without positions (or with auto-computed positions), the frontend runs dagre/elkjs to place them. Pinned nodes stay in place; un-pinned nodes are positioned by the layout engine.
- **Re-layout trigger**: A "Re-layout" button in the UI that calls POST /api/boards/:id/layout and re-renders. Useful after the LLM adds several new nodes.
- **LLM changes appear on canvas**: When the LLM adds/removes/modifies nodes or edges via MCP tools, the changes appear on the canvas after the next poll cycle. No page refresh needed.
- **Board save/discard from UI**: Buttons to save an ephemeral board with a name or discard it. These call POST /api/boards/:id/save and DELETE /api/boards/:id respectively.
- **End-to-end workflow**: A manual test scenario where the human opens a board, the LLM creates it via MCP, draws some nodes and edges, the human sees them, edits them, the LLM reads the changes via get_graph(), and responds with more modifications.

## Acceptance criteria

- [ ] New nodes added by the LLM appear on the canvas after the next poll cycle (≤2s)
- [ ] Auto-layout positions new un-pinned nodes without moving pinned nodes
- [ ] "Re-layout" button in the UI triggers full layout via POST /api/boards/:id/layout
- [ ] Board save button calls POST /api/boards/:id/save and the board name appears in the board list
- [ ] Board discard button calls DELETE /api/boards/:id and the board disappears from the list
- [ ] End-to-end manual test: LLM creates board via MCP → LLM adds nodes/edges → human sees changes → human edits board → LLM reads changes via get_graph() → LLM modifies → human sees LLM changes
- [ ] Turn-based flow works naturally: human prompts LLM ("look at the board"), LLM calls get_graph(), makes changes, changes appear on canvas

## Blocked by

- Issue 2 (MCP server)
- Issue 3 (Frontend — board list + Excalidraw canvas rendering)
- Issue 4 (Frontend — human creates and edits on canvas)