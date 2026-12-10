import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icono } from '../../shared/ui/icono/icono';
import { Insignia, TonoInsignia } from '../../shared/ui/insignia/insignia';
import { Tarjeta } from '../../shared/ui/tarjeta/tarjeta';
import { TarjetaResumen } from '../../shared/ui/tarjeta-resumen/tarjeta-resumen';
import { CondicionAcademica, CursoNotas, MisNotasEstudiante } from './mis-notas-estudiante';
import { MisNotasService } from './mis-notas.service';

export const CONDICIONES: Record<CondicionAcademica, { texto: string; tono: TonoInsignia }> = {
  APROBADO: { texto: 'Aprobado', tono: 'exito' },
  DESAPROBADO: { texto: 'Desaprobado', tono: 'peligro' },
  EN_CURSO: { texto: 'En curso', tono: 'info' },
};

/** 15 → "15" · 15.5 → "15.5" · 13.755 → "13.76" · null → "—". */
export function formatearNota(valor: number | null): string {
  return valor === null ? '—' : String(Math.round(valor * 100) / 100);
}

/** Cuántas evaluaciones del curso ya tienen nota. */
export function notasRegistradas(curso: CursoNotas): number {
  return curso.evaluaciones.filter((e) => e.valor !== null).length;
}

/**
 * Mis notas del estudiante (HU10).
 * Muestra, por cada curso del periodo abierto, las notas de cada evaluación con su peso,
 * el promedio ponderado y la condición (aprobado con 13 o más). Los cálculos los hace la API (HU09).
 */
@Component({
  selector: 'app-mis-notas',
  imports: [Icono, Insignia, RouterLink, Tarjeta, TarjetaResumen],
  templateUrl: './mis-notas.html',
  styleUrl: './mis-notas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MisNotas {
  private readonly servicio = inject(MisNotasService);

  protected readonly estado = signal<'cargando' | 'lista' | 'error'>('cargando');
  protected readonly notas = signal<MisNotasEstudiante | null>(null);

  protected readonly condiciones = CONDICIONES;
  protected readonly formatearNota = formatearNota;
  protected readonly notasRegistradas = notasRegistradas;

  protected readonly cursos = computed(() =>
    [...(this.notas()?.cursos ?? [])].sort((a, b) => a.codigoCurso.localeCompare(b.codigoCurso)),
  );

  protected readonly cuenta = computed(() => {
    const cursos = this.cursos();
    const contar = (condicion: CondicionAcademica) =>
      cursos.filter((c) => c.condicion === condicion).length;
    return {
      aprobados: contar('APROBADO'),
      desaprobados: contar('DESAPROBADO'),
      enCurso: contar('EN_CURSO'),
    };
  });

  protected readonly creditos = computed(() =>
    this.cursos().reduce((total, curso) => total + curso.creditos, 0),
  );

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.estado.set('cargando');
    this.servicio.misNotas().subscribe({
      next: (notas) => {
        this.notas.set(notas);
        this.estado.set('lista');
      },
      error: () => this.estado.set('error'),
    });
  }
}
