import { Component } from '@angular/core';
import { FCanvasChangeEvent, FCanvasComponent, FFlowModule, FZoomDirective } from '@foblex/flow';

import { FlowEdge, FlowNode } from '../shared/models/flow-model';
import { FlowService } from '../shared/services/flow.ts';



@Component({
  selector: 'app-flow-builder',
  imports: [FFlowModule],
  standalone: true,
  templateUrl: './flow-builder.html',
  styleUrl: './flow-builder.css',
})
export class FlowBuilder {

  flow = inject(FlowService);

  // ── Canvas events ──────────────────────────────────────
  onNodeSelected(nodeId: string): void {
    this.flow.selectNode(nodeId === '' ? null : nodeId);
  }

  onNodeDeleted(nodeId: string): void {
    this.flow.deleteNode(nodeId);
  }

  onNodeMoved(event: { id: string; x: number; y: number }): void {
    this.flow.moveNode(event.id, event.x, event.y);
  }

  onStartNodeChanged(nodeId: string): void {
    this.flow.setStartNode(nodeId);
  }

  onEdgeCreated(edge: FlowEdge): void {
    this.flow.addEdge(edge);
  }

  onEdgeDeleted(edgeId: string): void {
    this.flow.deleteEdge(edgeId);
  }

  onConditionChanged(event: { id: string; condition: string }): void {
    this.flow.updateEdgeCondition(event.id, event.condition);
  }

  // ── Toolbar events ─────────────────────────────────────
  onAddNode(): void {
    this.flow.addNode();
  }

  onReset(): void {
    if (confirm('Reset the entire flow? This cannot be undone.')) {
      this.flow.resetFlow();
    }
  }

  onImport(json: string): void {
    const result = this.flow.importJson(json);
    if (!result.success) {
      alert(result.error); // swap for a toast later
    }
  }

  onDownload(): void {
    const json = JSON.stringify(this.flow.exportJson(), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'flow.json';
    a.click();
    URL.revokeObjectURL(url);
  }
}
