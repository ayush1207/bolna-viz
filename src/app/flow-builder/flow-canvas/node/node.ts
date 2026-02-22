import { CommonModule } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { FlowNode } from '../../../shared/models/flow-model';

@Component({
  selector: 'app-node',
  imports: [CommonModule],
  templateUrl: './node.html',
  styleUrl: './node.css',
})
export class Node {
  // ── Inputs ──────────────────────────────────────────
  node    = input.required<FlowNode>();
  isSelected = input<boolean>(false);
  hasError   = input<boolean>(false); // e.g. missing description

  // ── Outputs (events up to canvas / builder) ──────────
  nodeClicked  = output<FlowNode>();
  nodeDeleted  = output<string>();       // emits node.id
  setAsStart   = output<string>();       // emits node.id
}
