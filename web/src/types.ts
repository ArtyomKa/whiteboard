export interface Board {
  id: string;
  name: string | null;
  created_at: string;
  updated_at: string;
}

export interface Node {
  id: string;
  board_id: string;
  label: string;
  type: "rectangle" | "diamond" | "ellipse";
  position_x: number | null;
  position_y: number | null;
  position_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface Edge {
  id: string;
  board_id: string;
  source_node_id: string;
  target_node_id: string;
  label: string | null;
  created_at: string;
  updated_at: string;
}

export interface Group {
  id: string;
  board_id: string;
  name: string;
  created_at: string;
  updated_at: string;
  nodeIds: string[];
}

export interface BoardDetail extends Board {
  nodes: Node[];
  edges: Edge[];
  groups: Group[];
}