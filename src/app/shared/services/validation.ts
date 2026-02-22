// src/app/services/validation.service.ts

import { Injectable, computed, inject } from '@angular/core';
import { FlowNode, FlowEdge } from '../models/flow-model';

// ── Validation result shapes ───────────────────────────────
export interface FieldError {
  nodeId: string;
  field:  'label' | 'id' | 'description' | 'prompt';
  message: string;
}

export interface EdgeError {
  edgeId:  string;
  message: string;
}

export interface ValidationResult {
  fieldErrors:       FieldError[];   // per-field inline errors (shown in sidebar)
  edgeErrors:        EdgeError[];    // per-edge errors
  globalErrors:      string[];       // shown in the validation bar on canvas
  disconnectedIds:   string[];       // node IDs that are floating
  nodeIdsWithErrors: Set<string>;    // quick lookup → red border on canvas
  isValid:           boolean;
}

@Injectable({ providedIn: 'root' })
export class ValidationService {

  // ────────────────────────────────────────────────────────
  // Main validation — called with current state snapshots
  // ────────────────────────────────────────────────────────
  validate(nodes: FlowNode[], edges: FlowEdge[]): ValidationResult {
    const fieldErrors:  FieldError[]  = [];
    const edgeErrors:   EdgeError[]   = [];
    const globalErrors: string[]      = [];

    // ── 1. Must have at least one node ──────────────────
    if (nodes.length === 0) {
      return {
        fieldErrors:       [],
        edgeErrors:        [],
        globalErrors:      ['Add at least one node to get started.'],
        disconnectedIds:   [],
        nodeIdsWithErrors: new Set(),
        isValid:           false,
      };
    }

    // ── 2. Start node must exist ─────────────────────────
    const startNodes = nodes.filter(n => n.isStart);
    if (startNodes.length === 0) {
      globalErrors.push('No start node defined. Mark one node as Start.');
    }
    if (startNodes.length > 1) {
      globalErrors.push('Only one start node is allowed.');
    }

    // ── 3. Per-node field validation ─────────────────────
    const seenIds = new Map<string, string>(); // id → first node label that used it

    nodes.forEach(node => {

      // ID must be non-empty
      if (!node.id.trim()) {
        fieldErrors.push({ nodeId: node.id, field: 'id', message: 'Node ID is required.' });
      }

      // ID must be unique
      if (node.id && seenIds.has(node.id)) {
        fieldErrors.push({
          nodeId:  node.id,
          field:   'id',
          message: `ID "${node.id}" is already used by "${seenIds.get(node.id)}".`,
        });
      } else if (node.id) {
        seenIds.set(node.id, node.label || node.id);
      }

      // ID format — no spaces, only alphanumeric/underscore/hyphen
      if (node.id && !/^[a-zA-Z0-9_-]+$/.test(node.id)) {
        fieldErrors.push({
          nodeId:  node.id,
          field:   'id',
          message: 'ID can only contain letters, numbers, hyphens, and underscores.',
        });
      }

      // Label required
      if (!node.label.trim()) {
        fieldErrors.push({ nodeId: node.id, field: 'label', message: 'Label is required.' });
      }

      // Description required
      if (!node.description.trim()) {
        fieldErrors.push({ nodeId: node.id, field: 'description', message: 'Description is required.' });
      }

      // Prompt required
      if (!node.prompt.trim()) {
        fieldErrors.push({ nodeId: node.id, field: 'prompt', message: 'Prompt is required.' });
      }
    });

    // ── 4. Edge validation ───────────────────────────────
    const nodeIds = new Set(nodes.map(n => n.id));

    edges.forEach(edge => {

      // Target node must still exist
      if (!nodeIds.has(edge.toNodeId)) {
        edgeErrors.push({
          edgeId:  edge.id,
          message: `Edge points to unknown node "${edge.toNodeId}".`,
        });
      }

      // Condition text is recommended (warn, not error)
      if (!edge.condition.trim()) {
        edgeErrors.push({
          edgeId:  edge.id,
          message: `Edge from "${edge.fromNodeId}" to "${edge.toNodeId}" has no condition.`,
        });
      }
    });

    // ── 5. Disconnected nodes (warn) ─────────────────────
    const disconnectedIds: string[] = [];

    if (nodes.length > 1) {
      nodes.forEach(node => {
        const hasIncoming = edges.some(e => e.toNodeId   === node.id);
        const hasOutgoing = edges.some(e => e.fromNodeId === node.id);

        // Start node only needs outgoing (nothing points to it)
        // All other nodes need at least one connection
        if (node.isStart && !hasOutgoing && nodes.length > 1) {
          disconnectedIds.push(node.id);
          globalErrors.push(`Start node "${node.label}" has no outgoing connections.`);
        } else if (!node.isStart && !hasIncoming && !hasOutgoing) {
          disconnectedIds.push(node.id);
          globalErrors.push(`Node "${node.label}" is disconnected.`);
        }
      });
    }

    // ── 6. Build quick-lookup set of node IDs with errors ─
    const nodeIdsWithErrors = new Set<string>([
      ...fieldErrors.map(e => e.nodeId),
      ...disconnectedIds,
    ]);

    const isValid =
      fieldErrors.length  === 0 &&
      edgeErrors.length   === 0 &&
      globalErrors.length === 0 &&
      startNodes.length   === 1;

    return {
      fieldErrors,
      edgeErrors,
      globalErrors,
      disconnectedIds,
      nodeIdsWithErrors,
      isValid,
    };
  }

  // ────────────────────────────────────────────────────────
  // Helpers used by the sidebar form (single-field checks)
  // ────────────────────────────────────────────────────────

  validateNodeId(id: string, allNodes: FlowNode[], currentNodeId: string): string | null {
    if (!id.trim()) return 'Node ID is required.';

    if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
      return 'Only letters, numbers, hyphens, and underscores allowed.';
    }

    const duplicate = allNodes.find(n => n.id === id && n.id !== currentNodeId);
    if (duplicate) {
      return `ID "${id}" is already used by "${duplicate.label}".`;
    }

    return null; // no error
  }

  validateLabel(label: string): string | null {
    if (!label.trim()) return 'Label is required.';
    if (label.length > 60) return 'Label must be 60 characters or fewer.';
    return null;
  }

  validateDescription(desc: string): string | null {
    if (!desc.trim()) return 'Description is required.';
    return null;
  }

  validatePrompt(prompt: string): string | null {
    if (!prompt.trim()) return 'Prompt is required.';
    return null;
  }
}