// src/app/services/flow.service.ts

import { Injectable, computed, signal, inject } from '@angular/core';
import { FlowEdge, FlowNode, FlowState } from '../models/flow-model';
import { ValidationService, ValidationResult } from './validation';
import { uid } from '../utils/uid';

@Injectable({ providedIn: 'root' })
export class FlowService {

  private validation = inject(ValidationService);

  // ── Single source of truth ─────────────────────────────
  private state = signal<FlowState>({
    nodes:          [],
    edges:          [],
    selectedNodeId: null,
    selectedEdgeId: null,
  });

  // ── Public read-only selectors ─────────────────────────
  nodes          = computed(() => this.state().nodes);
  edges          = computed(() => this.state().edges);
  selectedNodeId = computed(() => this.state().selectedNodeId);

  selectedNode = computed(() =>
    this.state().nodes.find(n => n.id === this.state().selectedNodeId) ?? null
  );

  // Outgoing edges for the currently selected node
  selectedNodeEdges = computed(() => {
    const id = this.state().selectedNodeId;
    if (!id) return [];
    return this.state().edges.filter(e => e.fromNodeId === id);
  });

  // ── Validation (recomputes whenever state changes) ──────
  validation$ = computed<ValidationResult>(() =>
    this.validation.validate(this.state().nodes, this.state().edges)
  );

  // Convenience shortcuts used in templates
  validationErrors    = computed(() => this.validation$().globalErrors);
  nodeIdsWithErrors   = computed(() => this.validation$().nodeIdsWithErrors);
  disconnectedNodeIds = computed(() => this.validation$().disconnectedIds);
  isFlowValid         = computed(() => this.validation$().isValid);
  fieldErrors         = computed(() => this.validation$().fieldErrors);
  edgeErrors          = computed(() => this.validation$().edgeErrors);

  // ── JSON export schema ──────────────────────────────────
  exportJson = computed(() => {
    const { nodes, edges } = this.state();
    return {
      start_node_id: nodes.find(n => n.isStart)?.id ?? null,
      nodes: nodes.map(node => ({
        id:          node.id,
        label:       node.label,
        description: node.description,
        prompt:      node.prompt,
        edges: edges
          .filter(e => e.fromNodeId === node.id)
          .map(e => ({
            to_node_id: e.toNodeId,
            condition:  e.condition,
          })),
      })),
    };
  });

  // ────────────────────────────────────────────────────────
  // NODE MUTATIONS
  // ────────────────────────────────────────────────────────

  addNode(): void {
    const id    = uid();
    const nodes = this.state().nodes;

    const newNode: FlowNode = {
      id,
      label:       `Node ${nodes.length + 1}`,
      description: '',
      prompt:      '',
      position: {
        x: 120 + (nodes.length % 5) * 260,
        y: 100 + Math.floor(nodes.length / 5) * 200,
      },
      isStart: nodes.length === 0,
    };

    this.state.update(s => ({ ...s, nodes: [...s.nodes, newNode] }));
  }

  deleteNode(nodeId: string): void {
    this.state.update(s => {
      let nodes = s.nodes.filter(n => n.id !== nodeId);
      const edges = s.edges.filter(
        e => e.fromNodeId !== nodeId && e.toNodeId !== nodeId
      );

      // Re-assign start if we deleted the start node
      if (nodes.length > 0 && !nodes.some(n => n.isStart)) {
        nodes = nodes.map((n, i) => ({ ...n, isStart: i === 0 }));
      }

      return {
        ...s,
        nodes,
        edges,
        selectedNodeId: s.selectedNodeId === nodeId ? null : s.selectedNodeId,
      };
    });
  }

  updateNode(nodeId: string, changes: Partial<FlowNode>): void {
    this.state.update(s => ({
      ...s,
      nodes: s.nodes.map(n => n.id === nodeId ? { ...n, ...changes } : n),
    }));
  }

  moveNode(nodeId: string, x: number, y: number): void {
    this.state.update(s => ({
      ...s,
      nodes: s.nodes.map(n =>
        n.id === nodeId ? { ...n, position: { x, y } } : n
      ),
    }));
  }

  setStartNode(nodeId: string): void {
    this.state.update(s => ({
      ...s,
      nodes: s.nodes.map(n => ({ ...n, isStart: n.id === nodeId })),
    }));
  }

  selectNode(nodeId: string | null): void {
    this.state.update(s => ({ ...s, selectedNodeId: nodeId }));
  }

  // ────────────────────────────────────────────────────────
  // EDGE MUTATIONS
  // ────────────────────────────────────────────────────────

  addEdge(edge: FlowEdge): void {
    this.state.update(s => ({ ...s, edges: [...s.edges, edge] }));
  }

  deleteEdge(edgeId: string): void {
    this.state.update(s => ({
      ...s,
      edges: s.edges.filter(e => e.id !== edgeId),
    }));
  }

  updateEdgeCondition(edgeId: string, condition: string): void {
    this.state.update(s => ({
      ...s,
      edges: s.edges.map(e => e.id === edgeId ? { ...e, condition } : e),
    }));
  }

  // ────────────────────────────────────────────────────────
  // IMPORT / EXPORT
  // ────────────────────────────────────────────────────────

  importJson(jsonString: string): { success: boolean; error?: string } {
    try {
      const parsed = JSON.parse(jsonString);

      if (!Array.isArray(parsed.nodes)) {
        return { success: false, error: 'Invalid JSON: missing "nodes" array.' };
      }

      const nodes: FlowNode[] = parsed.nodes.map((n: any, i: number) => ({
        id:          String(n.id ?? uid()),
        label:       String(n.label ?? n.id ?? `Node ${i + 1}`),
        description: String(n.description ?? ''),
        prompt:      String(n.prompt ?? ''),
        position: {
          x: 120 + (i % 5) * 260,
          y: 100 + Math.floor(i / 5) * 200,
        },
        isStart: n.id === parsed.start_node_id,
      }));

      const edges: FlowEdge[] = [];
      parsed.nodes.forEach((n: any) => {
        (n.edges ?? []).forEach((e: any) => {
          edges.push({
            id:         uid(),
            fromNodeId: String(n.id),
            toNodeId:   String(e.to_node_id),
            outputId:   `out_${n.id}`,
            inputId:    `in_${e.to_node_id}`,
            condition:  String(e.condition ?? ''),
          });
        });
      });

      this.state.set({
        nodes,
        edges,
        selectedNodeId: null,
        selectedEdgeId: null,
      });

      return { success: true };

    } catch {
      return { success: false, error: 'Could not parse JSON. Check the format and try again.' };
    }
  }

  downloadJson(): void {
    const json = JSON.stringify(this.exportJson(), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'flow.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  resetFlow(): void {
    this.state.set({
      nodes:          [],
      edges:          [],
      selectedNodeId: null,
      selectedEdgeId: null,
    });
  }
}