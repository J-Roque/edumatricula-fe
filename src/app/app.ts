import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Notificaciones } from './shared/ui/notificaciones/notificaciones';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Notificaciones],
  template: `
    <router-outlet />
    <app-notificaciones />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
