import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { createTools, type ToolContext } from "./tools.js";

const apiUrl = process.env.WHITEBOARD_API_URL ?? "http://localhost:3000";
const ctx: ToolContext = { apiUrl, activeBoardId: null };
const tools = createTools(ctx);

const server = new McpServer({ name: "whiteboard", version: "0.1.0" });

server.tool("create_whiteboard", "Create a new whiteboard", {}, async () => {
  const result = await tools.create_whiteboard({});
  return { content: [{ type: "text", text: JSON.stringify(result) }] };
});

server.tool("list_whiteboards", "List all whiteboards", {}, async () => {
  const result = await tools.list_whiteboards({});
  return { content: [{ type: "text", text: JSON.stringify(result) }] };
});

server.tool(
  "save_whiteboard",
  "Save a whiteboard with a name",
  { id: z.string().describe("Board ID"), name: z.string().describe("Board name") },
  async ({ id, name }) => {
    const result = await tools.save_whiteboard({ id, name });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  }
);

server.tool(
  "open_whiteboard",
  "Open an existing whiteboard, setting it as the active board",
  { id: z.string().describe("Board ID to open") },
  async ({ id }) => {
    const result = await tools.open_whiteboard({ id });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  }
);

server.tool(
  "add_node",
  "Add a node to the active whiteboard",
  {
    id: z.string().describe("Node ID"),
    label: z.string().describe("Node label"),
    type: z.enum(["rectangle", "diamond", "ellipse"]).optional().describe("Node shape type"),
  },
  async ({ id, label, type }) => {
    const result = await tools.add_node({ id, label, type: type ?? "rectangle" });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  }
);

server.tool(
  "remove_node",
  "Remove a node from the active whiteboard",
  { id: z.string().describe("Node ID to remove") },
  async ({ id }) => {
    const result = await tools.remove_node({ id });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  }
);

server.tool(
  "update_node",
  "Update a node's properties",
  {
    id: z.string().describe("Node ID"),
    label: z.string().optional().describe("New label"),
    type: z.enum(["rectangle", "diamond", "ellipse"]).optional().describe("New shape type"),
  },
  async ({ id, label, type }) => {
    const args: Record<string, unknown> = { id };
    if (label !== undefined) args.label = label;
    if (type !== undefined) args.type = type;
    const result = await tools.update_node(args);
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  }
);

server.tool(
  "add_edge",
  "Add a directed edge between two nodes",
  {
    from: z.string().describe("Source node ID"),
    to: z.string().describe("Target node ID"),
    label: z.string().optional().describe("Edge label"),
  },
  async ({ from, to, label }) => {
    const args: Record<string, unknown> = { from, to };
    if (label !== undefined) args.label = label;
    const result = await tools.add_edge(args);
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  }
);

server.tool(
  "remove_edge",
  "Remove an edge from the active whiteboard",
  { id: z.string().describe("Edge ID to remove") },
  async ({ id }) => {
    const result = await tools.remove_edge({ id });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  }
);

server.tool(
  "get_graph",
  "Get the full graph (nodes, edges, groups) of the active whiteboard",
  {},
  async () => {
    const result = await tools.get_graph({});
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  }
);

server.tool(
  "group_nodes",
  "Group nodes into a named cluster",
  {
    ids: z.array(z.string()).describe("Node IDs to group"),
    label: z.string().optional().describe("Group name"),
  },
  async ({ ids, label }) => {
    const args: Record<string, unknown> = { ids };
    if (label !== undefined) args.label = label;
    const result = await tools.group_nodes(args);
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  }
);

server.tool(
  "ungroup",
  "Remove a group (keeps nodes)",
  { id: z.string().describe("Group ID to remove") },
  async ({ id }) => {
    const result = await tools.ungroup({ id });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("MCP server error:", err);
  process.exit(1);
});