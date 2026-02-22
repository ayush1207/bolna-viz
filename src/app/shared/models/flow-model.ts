// src/app/models/flow.models.ts

export interface FlowPosition {
  x: number;
  y: number;
}

export interface FlowEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  condition: string;
  // these map directly to foblex's output/input IDs
  outputId: string;  // "out_<fromNodeId>"
  inputId: string;   // "in_<toNodeId>"
}

export interface FlowNode {
  id: string;
  label: string;
  description: string;
  prompt: string;
  position: FlowPosition;
  isStart: boolean;
}

export interface FlowState {
  nodes: FlowNode[];
  edges: FlowEdge[];
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
}