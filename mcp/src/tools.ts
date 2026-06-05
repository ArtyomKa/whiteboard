import { ApiClient } from "./client.js";

export interface ToolContext {
  apiUrl: string;
  activeBoardId: string | null;
}

function requireActiveBoard(ctx: ToolContext): string {
  if (!ctx.activeBoardId) {
    throw new Error("No active board. Call open_whiteboard or create_whiteboard first.");
  }
  return ctx.activeBoardId;
}

export function createTools(ctx: ToolContext) {
  const api = new ApiClient(ctx.apiUrl);

  return {
    create_whiteboard: async (_args: Record<string, unknown>) => {
      const result = await api.post("/api/boards") as Record<string, unknown>;
      ctx.activeBoardId = result.id as string;
      return result;
    },

    open_whiteboard: async (args: Record<string, unknown>) => {
      const id = args.id as string;
      const result = await api.get(`/api/boards/${id}`) as Record<string, unknown>;
      ctx.activeBoardId = id;
      return result;
    },

    list_whiteboards: async (_args: Record<string, unknown>) => {
      return api.get("/api/boards");
    },

    save_whiteboard: async (args: Record<string, unknown>) => {
      const id = args.id as string;
      const name = args.name as string;
      return api.post(`/api/boards/${id}/save`, { name });
    },

    add_node: async (args: Record<string, unknown>) => {
      const boardId = requireActiveBoard(ctx);
      const id = args.id as string;
      const label = args.label as string;
      const type = (args.type as string) ?? "rectangle";
      return api.post(`/api/boards/${boardId}/nodes`, { id, label, type });
    },

    remove_node: async (args: Record<string, unknown>) => {
      const boardId = requireActiveBoard(ctx);
      const nodeId = args.id as string;
      return api.delete(`/api/boards/${boardId}/nodes/${nodeId}`);
    },

    update_node: async (args: Record<string, unknown>) => {
      const boardId = requireActiveBoard(ctx);
      const nodeId = args.id as string;
      const body: Record<string, string> = {};
      if (args.label !== undefined) body.label = args.label as string;
      if (args.type !== undefined) body.type = args.type as string;
      return api.patch(`/api/boards/${boardId}/nodes/${nodeId}`, body);
    },

    add_edge: async (args: Record<string, unknown>) => {
      const boardId = requireActiveBoard(ctx);
      const sourceNodeId = args.from as string;
      const targetNodeId = args.to as string;
      const body: Record<string, string> = { sourceNodeId, targetNodeId };
      if (args.label !== undefined) body.label = args.label as string;
      return api.post(`/api/boards/${boardId}/edges`, body);
    },

    remove_edge: async (args: Record<string, unknown>) => {
      const boardId = requireActiveBoard(ctx);
      const edgeId = args.id as string;
      return api.delete(`/api/boards/${boardId}/edges/${edgeId}`);
    },

    get_graph: async (_args: Record<string, unknown>) => {
      const boardId = requireActiveBoard(ctx);
      return api.get(`/api/boards/${boardId}`);
    },

    group_nodes: async (args: Record<string, unknown>) => {
      const boardId = requireActiveBoard(ctx);
      const nodeIds = args.ids as string[];
      const name = (args.label as string) ?? "Group";
      return api.post(`/api/boards/${boardId}/groups`, { name, nodeIds });
    },

    ungroup: async (args: Record<string, unknown>) => {
      const boardId = requireActiveBoard(ctx);
      const groupId = args.id as string;
      return api.delete(`/api/boards/${boardId}/groups/${groupId}`);
    },
  };
}