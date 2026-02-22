import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { input, output, signal } from '@angular/core';
import { FlowEdge } from '../../../shared/models/flow-model';

@Component({
  selector: 'app-edge',
  imports: [CommonModule, FormsModule],
  templateUrl: './edge.html',
  styleUrl: './edge.css',
})
export class Edge {
  // ── Inputs ──────────────────────────────────────────
  edge = input.required<FlowEdge>();

  // ── Outputs ─────────────────────────────────────────
  edgeDeleted         = output<string>();         // emits edge.id
  conditionChanged    = output<{ id: string; condition: string }>();

  // ── Local state ─────────────────────────────────────
  isEditing = signal(false);
  editValue = signal('');

  startEdit(event: MouseEvent): void {
    event.stopPropagation();
    this.editValue.set(this.edge().condition);
    this.isEditing.set(true);
  }

  confirmEdit(): void {
    const trimmed = this.editValue().trim();
    this.conditionChanged.emit({ id: this.edge().id, condition: trimmed });
    this.isEditing.set(false);
  }

  cancelEdit(): void {
    this.isEditing.set(false);
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter')  this.confirmEdit();
    if (event.key === 'Escape') this.cancelEdit();
  }

  deleteEdge(event: MouseEvent): void {
    event.stopPropagation();
    this.edgeDeleted.emit(this.edge().id);
  }
}
