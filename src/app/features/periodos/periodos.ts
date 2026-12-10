import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icono } from '../../shared/ui/icono/icono';
import { Insignia } from '../../shared/ui/insignia/insignia';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { Tarjeta } from '../../shared/ui/tarjeta/tarjeta';
import { FormularioPeriodo } from './formulario-periodo/formulario-periodo';
import { Periodo, formatearFecha } from './periodo';
import { PeriodosService } from './periodos.service';

@Component({
  selector: 'app-periodos',
  imports: [FormularioPeriodo, Icono, Insignia, RouterLink, Tarjeta],
  templateUrl: './periodos.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Periodos {
  private readonly servicio = inject(PeriodosService);
  private readonly notificaciones = inject(NotificacionService);

  protected readonly periodos = signal<Periodo[]>([]);
  protected readonly cargando = signal(true);
  protected readonly formularioAbierto = signal(false);
  protected readonly formatearFecha = formatearFecha;

  protected readonly abiertos = computed(
    () => this.periodos().filter((p) => p.estado === 'ABIERTO').length,
  );

  constructor() {
    this.servicio.listar().subscribe({
      next: (lista) => {
        this.periodos.set(ordenar(lista));
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  protected guardado(periodo: Periodo): void {
    this.formularioAbierto.set(false);
    this.periodos.update((lista) => ordenar([periodo, ...lista]));
    this.notificaciones.exito(
      `Se creó el periodo ${periodo.codigo}. Ya puedes registrar sus secciones.`,
    );
  }
}

function ordenar(lista: Periodo[]): Periodo[] {
  return [...lista].sort((a, b) => b.inicioMatricula.localeCompare(a.inicioMatricula));
}
