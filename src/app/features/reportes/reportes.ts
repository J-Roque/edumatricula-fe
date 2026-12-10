import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { Icono } from '../../shared/ui/icono/icono';
import { Insignia, TonoInsignia } from '../../shared/ui/insignia/insignia';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { Tarjeta } from '../../shared/ui/tarjeta/tarjeta';
import { TarjetaResumen } from '../../shared/ui/tarjeta-resumen/tarjeta-resumen';
import { Curso } from '../cursos/curso';
import { CursosService } from '../cursos/cursos.service';
import { Docente } from '../docentes/docente';
import { DocentesService } from '../docentes/docentes.service';
import { Periodo } from '../periodos/periodo';
import { PeriodosService } from '../periodos/periodos.service';
import { FiltrosReporte, ReporteMatriculados, SeccionReporte } from './reporte-matriculados';
import { ReportesService } from './reportes.service';

/** Cómo se ve la ocupación de una sección: llena (100 %), casi llena (80 % o más) o con cupos. */
export function estadoOcupacion(seccion: Pick<SeccionReporte, 'ocupacion'>): {
  texto: string;
  tono: TonoInsignia;
} {
  if (seccion.ocupacion >= 100) return { texto: 'Llena', tono: 'peligro' };
  if (seccion.ocupacion >= 80) return { texto: 'Casi llena', tono: 'aviso' };
  return { texto: 'Con cupos', tono: 'exito' };
}

/** 87.5 → "87.5 %" · 100 → "100 %". */
export function formatearPorcentaje(valor: number): string {
  return `${Math.round(valor * 10) / 10} %`;
}

/** Periodo que se muestra al abrir: el abierto; si no hay, el más reciente. */
export function periodoInicial(periodos: Periodo[]): Periodo | null {
  const abierto = periodos.find((p) => p.estado === 'ABIERTO');
  if (abierto) return abierto;
  return (
    [...periodos].sort((a, b) => b.inicioMatricula.localeCompare(a.inicioMatricula))[0] ?? null
  );
}

/**
 * Reporte de matriculados por sección (HU11, T27).
 * Secretaría elige el periodo y, si quiere, un curso o un docente; ve vacantes, matriculados y
 * ocupación de cada sección, y puede descargar el mismo reporte en CSV. Los totales los calcula la API.
 */
@Component({
  selector: 'app-reportes',
  imports: [Icono, Insignia, Tarjeta, TarjetaResumen],
  templateUrl: './reportes.html',
  styleUrl: './reportes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Reportes {
  private readonly reportes = inject(ReportesService);
  private readonly periodosService = inject(PeriodosService);
  private readonly cursosService = inject(CursosService);
  private readonly docentesService = inject(DocentesService);
  private readonly notificaciones = inject(NotificacionService);

  protected readonly estado = signal<'cargando' | 'listo' | 'sin-periodos' | 'error'>('cargando');
  protected readonly periodos = signal<Periodo[]>([]);
  protected readonly cursos = signal<Curso[]>([]);
  protected readonly docentes = signal<Docente[]>([]);
  protected readonly filtros = signal<FiltrosReporte | null>(null);
  protected readonly reporte = signal<ReporteMatriculados | null>(null);
  protected readonly consultando = signal(false);
  protected readonly descargando = signal(false);

  protected readonly estadoOcupacion = estadoOcupacion;
  protected readonly formatearPorcentaje = formatearPorcentaje;

  protected readonly secciones = computed(() =>
    [...(this.reporte()?.secciones ?? [])].sort(
      (a, b) =>
        a.cursoNombre.localeCompare(b.cursoNombre) ||
        a.seccionCodigo.localeCompare(b.seccionCodigo),
    ),
  );

  protected readonly seccionesLlenas = computed(
    () => this.secciones().filter((s) => s.ocupacion >= 100).length,
  );

  protected readonly hayFiltros = computed(() => {
    const filtros = this.filtros();
    return filtros !== null && (filtros.cursoId !== null || filtros.docenteId !== null);
  });

  constructor() {
    this.cargarOpciones();
  }

  /** Carga los periodos, cursos y docentes para los filtros y luego el reporte del periodo inicial. */
  protected cargarOpciones(): void {
    this.estado.set('cargando');
    forkJoin({
      periodos: this.periodosService.listar(),
      cursos: this.cursosService.listar(),
      docentes: this.docentesService.listar(),
    }).subscribe({
      next: ({ periodos, cursos, docentes }) => {
        this.periodos.set(
          [...periodos].sort((a, b) => b.inicioMatricula.localeCompare(a.inicioMatricula)),
        );
        this.cursos.set([...cursos].sort((a, b) => a.nombre.localeCompare(b.nombre)));
        this.docentes.set(
          [...docentes].sort((a, b) =>
            `${a.apellidos} ${a.nombres}`.localeCompare(`${b.apellidos} ${b.nombres}`),
          ),
        );
        const inicial = periodoInicial(periodos);
        if (!inicial) {
          this.estado.set('sin-periodos');
          return;
        }
        this.estado.set('listo');
        this.consultar({ periodoId: inicial.id, cursoId: null, docenteId: null });
      },
      error: () => this.estado.set('error'),
    });
  }

  protected cambiarPeriodo(valor: string): void {
    this.consultar({ ...this.filtros()!, periodoId: Number(valor) });
  }

  protected cambiarCurso(valor: string): void {
    this.consultar({ ...this.filtros()!, cursoId: valor ? Number(valor) : null });
  }

  protected cambiarDocente(valor: string): void {
    this.consultar({ ...this.filtros()!, docenteId: valor ? Number(valor) : null });
  }

  protected quitarFiltros(): void {
    this.consultar({ ...this.filtros()!, cursoId: null, docenteId: null });
  }

  /** Descarga el CSV con los mismos filtros que se ven en pantalla. */
  protected exportarCsv(): void {
    const filtros = this.filtros();
    const reporte = this.reporte();
    if (!filtros || !reporte) return;
    this.descargando.set(true);
    this.reportes.matriculadosCsv(filtros).subscribe({
      next: (archivo) => {
        this.descargando.set(false);
        const enlace = document.createElement('a');
        enlace.href = URL.createObjectURL(archivo);
        enlace.download = `matriculados-${reporte.periodoCodigo}.csv`;
        enlace.click();
        URL.revokeObjectURL(enlace.href);
        this.notificaciones.exito(`Se descargó el reporte del periodo ${reporte.periodoCodigo}.`);
      },
      error: () => this.descargando.set(false),
    });
  }

  private consultar(filtros: FiltrosReporte): void {
    this.filtros.set(filtros);
    this.consultando.set(true);
    this.reportes.matriculados(filtros).subscribe({
      next: (reporte) => {
        this.reporte.set(reporte);
        this.consultando.set(false);
      },
      error: () => {
        this.reporte.set(null);
        this.consultando.set(false);
      },
    });
  }
}
