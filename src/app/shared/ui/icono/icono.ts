import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type NombreIcono =
  | 'alerta'
  | 'birrete'
  | 'buscar'
  | 'calendario'
  | 'campana'
  | 'capas'
  | 'cerrar'
  | 'check'
  | 'derecha'
  | 'descargar'
  | 'editar'
  | 'grafico'
  | 'info'
  | 'inicio'
  | 'izquierda'
  | 'libro'
  | 'mas'
  | 'matricula'
  | 'menu'
  | 'notas'
  | 'reloj'
  | 'salir'
  | 'usuario'
  | 'usuarios';

/**
 * Ícono de línea en SVG, sin librerías externas. Toma el color del texto (currentColor).
 * Uso: <app-icono nombre="libro" [tamano]="20" />
 */
@Component({
  selector: 'app-icono',
  templateUrl: './icono.html',
  styleUrl: './icono.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class Icono {
  readonly nombre = input.required<NombreIcono>();
  readonly tamano = input(20);
}
