import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FlowBuilder } from './flow-builder/flow-builder';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, FlowBuilder],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class App {
  protected readonly title = signal('bolna-viz');
}
