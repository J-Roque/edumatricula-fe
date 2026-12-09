import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DialogoConfirmacion } from '../../shared/ui/dialogo-confirmacion/dialogo-confirmacion';
import { Icono } from '../../shared/ui/icono/icono';
import { Insignia, TonoInsignia } from '../../shared/ui/insignia/insignia';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { Paginador } from '../../shared/ui/paginador/paginador';
import { Tarjeta } from '../../shared/ui/tarjeta/tarjeta';
import { TarjetaResumen } from '../../shared/ui/tarjeta-resumen/tarjeta-resumen';
import { MATRICULAS_EJEMPLO, Matricula, OCUPACION_EJEMPLO, Periodo } from './datos-ejemplo';

const FILAS_POR_PAGINA = 5;

const TONO_POR_ESTADO: Record<Matricula['estado'], TonoInsignia> = {
  MATRICULADA: 'exito',
  PENDIENTE: 'aviso',
  RETIRADA: 'peligro',
};

const ETIQUETA_POR_ESTADO: Record<Matricula['estado'], string> = {
  MATRICULADA: 'Matriculada',
  PENDIENTE: 'Pendiente',
  RETIRADA: 'Retirada',
};

/**
 * Página de inicio con datos de ejemplo. Sirve de referencia visual para el resto de pantallas:
 * muestra cómo se usan las tarjetas, la tabla con paginación, las insignias, el diálogo y los avisos.
 * Cuando existan los endpoints, los datos de ejemplo se reemplazan por los de la API.
 */
@Component({
  selector: 'app-inicio',
  imports: [DialogoConfirmacion, Icono, Insignia, Paginador, Tarjeta, TarjetaResumen],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Inicio {
  private readonly notificaciones = inject(NotificacionService);

  protected readonly periodos: Periodo[] = ['Semestre', 'Año'];
  protected readonly periodo = signal<Periodo>('Semestre');

  protected readonly ocupacion = OCUPACION_EJEMPLO;
  protected readonly matriculas = signal(MATRICULAS_EJEMPLO);
  protected readonly pagina = signal(1);
  protected readonly filasPorPagina = FILAS_POR_PAGINA;
  protected readonly filasVisibles = computed(() => {
    const inicio = (this.pagina() - 1) * FILAS_POR_PAGINA;
    return this.matriculas().slice(inicio, inicio + FILAS_POR_PAGINA);
  });
  protected readonly tonoPorEstado = TONO_POR_ESTADO;
  protected readonly etiquetaPorEstado = ETIQUETA_POR_ESTADO;

  protected readonly pendientes = computed(
    () => this.matriculas().filter((matricula) => matricula.estado === 'PENDIENTE').length,
  );

  /** Matrícula que se está por retirar; mientras tenga valor, el diálogo de confirmación está abierto. */
  protected readonly porRetirar = signal<Matricula | null>(null);
  protected readonly mensajeRetiro = computed(() => {
    const matricula = this.porRetirar();
    return matricula
      ? `Se retirará a ${matricula.estudiante} de ${matricula.curso} y se liberará su cupo.`
      : '';
  });

  protected exportar(): void {
    this.notificaciones.info('La exportación a CSV se implementa en la tarea T26.');
  }

  protected confirmarRetiro(): void {
    const matricula = this.porRetirar();
    if (!matricula) {
      return;
    }
    this.matriculas.update((lista) =>
      lista.map((fila) => (fila.codigo === matricula.codigo ? { ...fila, estado: 'RETIRADA' } : fila)),
    );
    this.porRetirar.set(null);
    this.notificaciones.exito(`Se retiró a ${matricula.estudiante} de ${matricula.curso}.`);
  }
}
