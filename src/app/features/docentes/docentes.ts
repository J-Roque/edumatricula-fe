import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DialogoConfirmacion } from '../../shared/ui/dialogo-confirmacion/dialogo-confirmacion';
import { Icono } from '../../shared/ui/icono/icono';
import { Insignia } from '../../shared/ui/insignia/insignia';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { Paginador } from '../../shared/ui/paginador/paginador';
import { Tarjeta } from '../../shared/ui/tarjeta/tarjeta';
import { Docente } from './docente';
import { DocentesService } from './docentes.service';
import { FormularioDocente } from './formulario-docente/formulario-docente';

export type FiltroEstado = 'TODOS' | 'ACTIVOS' | 'INACTIVOS';

const FILAS_POR_PAGINA = 10;

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

@Component({
  selector: 'app-docentes',
  imports: [DialogoConfirmacion, FormularioDocente, Icono, Insignia, Paginador, Tarjeta],
  templateUrl: './docentes.html',
  styleUrl: './docentes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Docentes {
  private readonly servicio = inject(DocentesService);
  private readonly notificaciones = inject(NotificacionService);

  protected readonly docentes = signal<Docente[]>([]);
  protected readonly cargando = signal(true);
  protected readonly busqueda = signal('');
  protected readonly estado = signal<FiltroEstado>('TODOS');
  protected readonly pagina = signal(1);
  protected readonly filasPorPagina = FILAS_POR_PAGINA;

  protected readonly formularioAbierto = signal(false);
  protected readonly enEdicion = signal<Docente | null>(null);
  protected readonly porDesactivar = signal<Docente | null>(null);

  protected readonly opcionesEstado: { valor: FiltroEstado; etiqueta: string }[] = [
    { valor: 'TODOS', etiqueta: 'Todos' },
    { valor: 'ACTIVOS', etiqueta: 'Activos' },
    { valor: 'INACTIVOS', etiqueta: 'Inactivos' },
  ];

  protected readonly activos = computed(() => this.docentes().filter((d) => d.activo).length);

  protected readonly especialidades = computed(() =>
    [...new Set(this.docentes().map((d) => d.especialidad))].sort((a, b) => a.localeCompare(b)),
  );

  protected readonly filtrados = computed(() => {
    const texto = normalizar(this.busqueda().trim());
    const estado = this.estado();
    return this.docentes().filter((d) => {
      if (estado === 'ACTIVOS' && !d.activo) return false;
      if (estado === 'INACTIVOS' && d.activo) return false;
      if (!texto) return true;
      return normalizar(`${d.nombres} ${d.apellidos} ${d.especialidad} ${d.correo}`).includes(texto);
    });
  });

  protected readonly filasVisibles = computed(() => {
    const inicio = (this.pagina() - 1) * FILAS_POR_PAGINA;
    return this.filtrados().slice(inicio, inicio + FILAS_POR_PAGINA);
  });

  protected readonly mensajeDesactivar = computed(() => {
    const docente = this.porDesactivar();
    return docente
      ? `${docente.nombres} ${docente.apellidos} ya no podrá iniciar sesión ni registrar notas.`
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

  protected editar(docente: Docente): void {
    this.enEdicion.set(docente);
    this.formularioAbierto.set(true);
  }

  protected guardado(docente: Docente): void {
    const editado = this.enEdicion() !== null;
    this.formularioAbierto.set(false);
    this.reemplazar(docente);
    this.notificaciones.exito(
      editado
        ? `Se actualizaron los datos de ${docente.nombres} ${docente.apellidos}.`
        : `Se registró a ${docente.nombres} ${docente.apellidos}. Ya puede iniciar sesión con ${docente.correo}.`,
    );
  }

  protected activar(docente: Docente): void {
    this.cambiarEstado(docente, true);
  }

  protected confirmarDesactivar(): void {
    const docente = this.porDesactivar();
    this.porDesactivar.set(null);
    if (docente) {
      this.cambiarEstado(docente, false);
    }
  }

  private cambiarEstado(docente: Docente, activo: boolean): void {
    this.servicio.cambiarEstado(docente.id, activo).subscribe((actualizado) => {
      this.reemplazar(actualizado);
      this.notificaciones.exito(
        `Se ${activo ? 'activó' : 'desactivó'} a ${actualizado.nombres} ${actualizado.apellidos}.`,
      );
    });
  }

  private reemplazar(docente: Docente): void {
    this.docentes.update((lista) =>
      lista.some((d) => d.id === docente.id)
        ? lista.map((d) => (d.id === docente.id ? docente : d))
        : [docente, ...lista],
    );
  }

  private cargar(): void {
    this.servicio.listar().subscribe({
      next: (lista) => {
        this.docentes.set([...lista].sort((a, b) => b.id - a.id));
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }
}
