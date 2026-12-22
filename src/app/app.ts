import { Component, signal } from '@angular/core';
import {RouterOutlet, RouterLink, RouterLinkActive} from '@angular/router';
import { NgToastComponent } from 'ng-angular-popup';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgToastComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('frontend');
}
