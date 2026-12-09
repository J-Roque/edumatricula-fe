import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DialogoConfirmacion } from '../../shared/ui/dialogo-confirmacion/dialogo-confirmacion';
import { Icono } from '../../shared/ui/icono/icono';
import { Insignia } from '../../shared/ui/insignia/insignia';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { Paginador } from '../../shared/ui/paginador/paginador';
import { Tarjeta } from '../../shared/ui/tarjeta/tarjeta';
import { Estudiante } from './estudiante';
import { EstudiantesService } from './estudiantes.service';
import { FormularioEstudiante } from './formulario-estudiante/formulario-estudiante';

export type FiltroEstado = 'TODOS' | 'ACTIVOS' | 'INACTIVOS';

const FILAS_POR_PAGINA = 10;

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

@Component({
  selector: 'app-estudiantes',
  imports: [DialogoConfirmacion, FormularioEstudiante, Icono, Insignia, Paginador, Tarjeta],
  templateUrl: './estudiantes.html',
  styleUrl: './estudiantes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Estudiantes {
  private readonly servicio = inject(EstudiantesService);
  private readonly notificaciones = inject(NotificacionService);

  protected readonly estudiantes = signal<Estudiante[]>([]);
  protected readonly cargando = signal(true);
  protected readonly busqueda = signal('');
  protected readonly estado = signal<FiltroEstado>('TODOS');
  protected readonly pagina = signal(1);
  protected readonly filasPorPagina = FILAS_POR_PAGINA;

  protected readonly formularioAbierto = signal(false);
  protected readonly enEdicion = signal<Estudiante | null>(null);
  protected readonly porDesactivar = signal<Estudiante | null>(null);

  protected readonly opcionesEstado: { valor: FiltroEstado; etiqueta: string }[] = [
    { valor: 'TODOS', etiqueta: 'Todos' },
    { valor: 'ACTIVOS', etiqueta: 'Activos' },
    { valor: 'INACTIVOS', etiqueta: 'Inactivos' },
  ];

  protected readonly activos = computed(() => this.estudiantes().filter((e) => e.activo).length);

  protected readonly carreras = computed(() =>
    [...new Set(this.estudiantes().map((e) => e.carrera))].sort((a, b) => a.localeCompare(b)),
  );

  protected readonly filtrados = computed(() => {
    const texto = normalizar(this.busqueda().trim());
    const estado = this.estado();
    return this.estudiantes().filter((e) => {
      if (estado === 'ACTIVOS' && !e.activo) return false;
      if (estado === 'INACTIVOS' && e.activo) return false;
      if (!texto) return true;
      return normalizar(`${e.nombres} ${e.apellidos} ${e.codigo} ${e.dni} ${e.correo} ${e.carrera}`).includes(texto);
    });
  });

  protected readonly filasVisibles = computed(() => {
    const inicio = (this.pagina() - 1) * FILAS_POR_PAGINA;
    return this.filtrados().slice(inicio, inicio + FILAS_POR_PAGINA);
  });

  protected readonly mensajeDesactivar = computed(() => {
    const estudiante = this.porDesactivar();
    return estudiante
      ? `${estudiante.nombres} ${estudiante.apellidos} ya no podrá iniciar sesión ni matricularse. Su historial se conserva.`
      : '';
  });

  constructor() {
    this.cargar();
  }

  protected buscar(texto: string): void {
    this.busqueda.set(texto);
    this.pagina.set(1);
  }

  protected filtrarPorEstado(estado: FiltroEstado): void {
    this.estado.set(estado);
    this.pagina.set(1);
  }

  protected nuevo(): void {
    this.enEdicion.set(null);
    this.formularioAbierto.set(true);
  }

  protected editar(estudiante: Estudiante): void {
    this.enEdicion.set(estudiante);
    this.formularioAbierto.set(true);
  }

  protected guardado(estudiante: Estudiante): void {
    const editado = this.enEdicion() !== null;
    this.formularioAbierto.set(false);
    this.reemplazar(estudiante);
    this.notificaciones.exito(
      editado
        ? `Se actualizaron los datos de ${estudiante.nombres} ${estudiante.apellidos}.`
        : `Se registró a ${estudiante.nombres} ${estudiante.apellidos} con el código ${estudiante.codigo}.`,
    );
  }

  protected activar(estudiante: Estudiante): void {
    this.cambiarEstado(estudiante, true);
  }

  protected confirmarDesactivar(): void {
    const estudiante = this.porDesactivar();
    this.porDesactivar.set(null);
    if (estudiante) {
      this.cambiarEstado(estudiante, false);
    }
  }

  private cambiarEstado(estudiante: Estudiante, activo: boolean): void {
    this.servicio.cambiarEstado(estudiante.id, activo).subscribe((actualizado) => {
      this.reemplazar(actualizado);
      this.notificaciones.exito(
        `Se ${activo ? 'activó' : 'desactivó'} a ${actualizado.nombres} ${actualizado.apellidos}.`,
      );
    });
  }

  private reemplazar(estudiante: Estudiante): void {
    this.estudiantes.update((lista) =>
      lista.some((e) => e.id === estudiante.id)
        ? lista.map((e) => (e.id === estudiante.id ? estudiante : e))
        : [estudiante, ...lista],
    );
  }

  private cargar(): void {
    this.servicio.listar().subscribe({
      next: (lista) => {
        this.estudiantes.set([...lista].sort((a, b) => b.id - a.id));
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }
}
