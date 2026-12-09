import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DiaSemana } from '../matricula/oferta';
import { Icono } from '../../shared/ui/icono/icono';
import { Tarjeta } from '../../shared/ui/tarjeta/tarjeta';
import { TarjetaResumen } from '../../shared/ui/tarjeta-resumen/tarjeta-resumen';
import { CursoHorario, HorarioEstudiante } from './horario-estudiante';
import { HorarioService } from './horario.service';

const DIAS: { valor: DiaSemana; etiqueta: string; corta: string }[] = [
  { valor: 'LUNES', etiqueta: 'Lunes', corta: 'Lun' },
  { valor: 'MARTES', etiqueta: 'Martes', corta: 'Mar' },
  { valor: 'MIERCOLES', etiqueta: 'Miércoles', corta: 'Mié' },
  { valor: 'JUEVES', etiqueta: 'Jueves', corta: 'Jue' },
  { valor: 'VIERNES', etiqueta: 'Viernes', corta: 'Vie' },
  { valor: 'SABADO', etiqueta: 'Sábado', corta: 'Sáb' },
];

const COLORES = 4;

export interface BloqueEnGrilla {
  curso: CursoHorario;
  color: number;
  columna: number;
  filaInicio: number;
  filaFin: number;
  horas: string;
}

export function aMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function rangoHoras(hora: string, fin: string): string {
  return `${hora.slice(0, 5)}–${fin.slice(0, 5)}`;
}

export function textoHorario(curso: CursoHorario): string {
  return curso.horarios
    .map(
      (b) =>
        `${DIAS.find((d) => d.valor === b.diaSemana)?.corta} ${rangoHoras(b.horaInicio, b.horaFin)}`,
    )
    .join(', ');
}

/**
 * Horario semanal del estudiante y constancia de matrícula (HU07).
 * La constancia se arma en la misma página y se guarda como PDF con el diálogo de impresión del navegador.
 */
@Component({
  selector: 'app-horario',
  imports: [Icono, RouterLink, Tarjeta, TarjetaResumen],
  templateUrl: './horario.html',
  styleUrl: './horario.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Horario {
  private readonly servicio = inject(HorarioService);

  protected readonly horario = signal<HorarioEstudiante | null>(null);
  protected readonly cargando = signal(true);
  protected readonly textoHorario = textoHorario;
  protected readonly fechaEmision = new Date().toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  protected readonly cursos = computed(() =>
    [...(this.horario()?.cursos ?? [])].sort((a, b) => a.codigoCurso.localeCompare(b.codigoCurso)),
  );

  protected readonly horasSemanales = computed(() => {
    const minutos = this.cursos()
      .flatMap((c) => c.horarios)
      .reduce((suma, b) => suma + aMinutos(b.horaFin) - aMinutos(b.horaInicio), 0);
    return Math.round((minutos / 60) * 10) / 10;
  });

  protected readonly dias = computed(() => {
    const conSabado = this.cursos().some((c) => c.horarios.some((b) => b.diaSemana === 'SABADO'));
    return conSabado ? DIAS : DIAS.slice(0, 5);
  });

  private readonly limites = computed(() => {
    const bloques = this.cursos().flatMap((c) => c.horarios);
    if (bloques.length === 0) return { desde: 8, hasta: 14 };
    const desde = Math.floor(Math.min(...bloques.map((b) => aMinutos(b.horaInicio))) / 60);
    const hasta = Math.ceil(Math.max(...bloques.map((b) => aMinutos(b.horaFin))) / 60);
    return { desde, hasta };
  });

  protected readonly horas = computed(() => {
    const { desde, hasta } = this.limites();
    return Array.from({ length: hasta - desde }, (_, i) => ({
      texto: `${String(desde + i).padStart(2, '0')}:00`,
      fila: i * 2 + 2,
    }));
  });

  protected readonly filasGrilla = computed(() => {
    const { desde, hasta } = this.limites();
    return `auto repeat(${(hasta - desde) * 2}, 1.75rem)`;
  });

  protected readonly bloques = computed<BloqueEnGrilla[]>(() => {
    const inicio = this.limites().desde * 60;
    const dias = this.dias();
    return this.cursos().flatMap((curso, indice) =>
      curso.horarios.map((bloque) => ({
        curso,
        color: indice % COLORES,
        columna: dias.findIndex((d) => d.valor === bloque.diaSemana) + 2,
        filaInicio: Math.floor((aMinutos(bloque.horaInicio) - inicio) / 30) + 2,
        filaFin: Math.ceil((aMinutos(bloque.horaFin) - inicio) / 30) + 2,
        horas: rangoHoras(bloque.horaInicio, bloque.horaFin),
      })),
    );
  });

  constructor() {
    this.servicio.miHorario().subscribe({
      next: (horario) => {
        this.horario.set(horario);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  protected descargarConstancia(): void {
    window.print();
  }
}
