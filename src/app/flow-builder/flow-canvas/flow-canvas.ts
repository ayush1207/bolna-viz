import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { input, output, viewChild } from '@angular/core';
import { FCanvasComponent, FCreateConnectionEvent } from '@foblex/flow';
import { FlowEdge, FlowNode } from '../../shared/models/flow-model';
import { v4 as uuidv4 } from 'uuid';
type IPoint = { x: number; y: number };

@Component({
  selector: 'app-flow-canvas',
  imports: [CommonModule],
  templateUrl: './flow-canvas.html',
  styleUrl: './flow-canvas.css',
})
export class FlowCanvas {

  nodes          = input.required<FlowNode[]>();
  edges          = input.required<FlowEdge[]>();
  selectedNodeId = input<string | null>(null);

  nodeSelected     = output<string>();
  nodeDeleted      = output<string>();
  nodeMoved        = output<{ id: string; x: number; y: number }>();
  startNodeChanged = output<string>();
  edgeCreated      = output<FlowEdge>();
  edgeDeleted      = output<string>();
  conditionChanged = output<{ id: string; condition: string }>();

  private canvas = viewChild(FCanvasComponent);

  // ✅ nodeId comes from the template, position is plain IPoint
  onNodeMoved(nodeId: string, position: IPoint): void {
    this.nodeMoved.emit({ id: nodeId, x: position.x, y: position.y });
  }

  onNodeClick(node: FlowNode): void {
    this.nodeSelected.emit(node.id);
  }

  onNodeDeleted(nodeId: string): void {
    this.nodeDeleted.emit(nodeId);
  }

  onSetStart(nodeId: string): void {
    this.startNodeChanged.emit(nodeId);
  }

  onCreateConnection(event: FCreateConnectionEvent): void {
      if (!event.fOutputId || !event.fInputId) return;

    const fromNodeId = event.fOutputId.replace('out_', '');
    const toNodeId   = event.fInputId.replace('in_', '');

    if (fromNodeId === toNodeId) return;

    const duplicate = this.edges().some(
      e => e.fromNodeId === fromNodeId && e.toNodeId === toNodeId
    );
    if (duplicate) return;

    this.edgeCreated.emit({
      id:         uuidv4(),
      fromNodeId,
      toNodeId,
      outputId:   event.fOutputId,
      inputId:    event.fInputId,
      condition:  '',
    });
  }

  onEdgeDeleted(edgeId: string): void {
    this.edgeDeleted.emit(edgeId);
  }

  onConditionChanged(event: { id: string; condition: string }): void {
    this.conditionChanged.emit(event);
  }

  onCanvasBackgroundClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('canvas-host')) {
      this.nodeSelected.emit('');
    }
  }

  fitToScreen(): void {
    this.canvas()?.fitToScreen();
  }
}