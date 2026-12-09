import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DialogoConfirmacion } from '../../shared/ui/dialogo-confirmacion/dialogo-confirmacion';
import { Icono } from '../../shared/ui/icono/icono';
import { Insignia } from '../../shared/ui/insignia/insignia';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { Tarjeta } from '../../shared/ui/tarjeta/tarjeta';
import { TarjetaResumen } from '../../shared/ui/tarjeta-resumen/tarjeta-resumen';
import { MatriculaService } from './matricula.service';
import { BloqueHorario, DiaSemana, OfertaSeccion, Periodo } from './oferta';

/** cargando: pidiendo datos · lista: hay oferta · sin-periodo: la API respondió 404 · error: no se pudo cargar. */
export type EstadoPantalla = 'cargando' | 'lista' | 'sin-periodo' | 'error';

const DIAS: Record<DiaSemana, string> = {
  LUNES: 'Lun',
  MARTES: 'Mar',
  MIERCOLES: 'Mié',
  JUEVES: 'Jue',
  VIERNES: 'Vie',
  SABADO: 'Sáb',
};

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function sumarCreditos(secciones: { creditos: number }[]): number {
  return secciones.reduce((total, seccion) => total + seccion.creditos, 0);
}

/** "2027-03-01" → "01/03/2027", sin pasar por Date para no correr el día por la zona horaria. */
export function formatearFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

/** { LUNES, "08:00:00", "10:00:00" } → "Lun 08:00–10:00". */
export function formatearBloque(bloque: BloqueHorario): string {
  return `${DIAS[bloque.diaSemana]} ${bloque.horaInicio.slice(0, 5)}–${bloque.horaFin.slice(0, 5)}`;
}

function hoy(): string {
  const fecha = new Date();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

/**
 * Matrícula del estudiante (HU05, prototipo P3).
 * Muestra la oferta del periodo vigente, deja elegir una sección por curso y envía la matrícula.
 * Las reglas (cupos, cruces, prerrequisitos, créditos y fechas) las valida la API; si alguna falla,
 * el interceptor muestra el mensaje que devuelve el backend.
 */
@Component({
  selector: 'app-matricula',
  imports: [DialogoConfirmacion, Icono, Insignia, Tarjeta, TarjetaResumen],
  templateUrl: './matricula.html',
  styleUrl: './matricula.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Matricula {
  private readonly servicio = inject(MatriculaService);
  private readonly notificaciones = inject(NotificacionService);

  protected readonly estado = signal<EstadoPantalla>('cargando');
  protected readonly periodo = signal<Periodo | null>(null);
  protected readonly oferta = signal<OfertaSeccion[]>([]);
  protected readonly busqueda = signal('');
  /** Ids de las secciones elegidas que todavía no se envían. */
  protected readonly elegidas = signal<ReadonlySet<number>>(new Set());
  protected readonly confirmando = signal(false);
  protected readonly enviando = signal(false);
  /** Sección matriculada de la que el estudiante quiere retirarse (abre el diálogo). */
  protected readonly retirando = signal<OfertaSeccion | null>(null);
  protected readonly enRetiro = signal(false);

  protected readonly formatearFecha = formatearFecha;
  protected readonly formatearBloque = formatearBloque;

  protected readonly matriculadas = computed(() => this.oferta().filter((s) => s.matriculado));
  protected readonly seleccionadas = computed(() =>
    this.oferta().filter((s) => this.elegidas().has(s.seccionId)),
  );

  protected readonly creditosMatriculados = computed(() => sumarCreditos(this.matriculadas()));
  protected readonly creditosElegidos = computed(() => sumarCreditos(this.seleccionadas()));
  protected readonly creditosTotales = computed(
    () => this.creditosMatriculados() + this.creditosElegidos(),
  );
  protected readonly puedeRetirarse = computed(() => {
    const periodo = this.periodo();
    return periodo !== null && hoy() <= periodo.finRetiro;
  });

  protected readonly mensajeRetiro = computed(() => {
    const seccion = this.retirando();
    if (!seccion) return '';
    return `Te retirarás de ${seccion.cursoNombre} (${seccion.seccionCodigo}) y se liberará tu cupo. Esta acción no se puede deshacer. ¿Deseas continuar?`;
  });

  protected readonly maxCreditos = computed(() => this.periodo()?.maxCreditos ?? 0);
  protected readonly superaLimite = computed(() => this.creditosTotales() > this.maxCreditos());

  /** Cursos en los que el estudiante ya está matriculado (en cualquier sección). */
  private readonly cursosMatriculados = computed(
    () => new Set(this.matriculadas().map((s) => s.cursoId)),
  );

  protected readonly conCupo = computed(
    () => this.oferta().filter((s) => s.disponibles > 0 && !s.matriculado).length,
  );

  protected readonly filtradas = computed(() => {
    const texto = normalizar(this.busqueda().trim());
    if (!texto) return this.oferta();
    return this.oferta().filter((s) =>
      normalizar(
        `${s.cursoNombre} ${s.cursoCodigo} ${s.seccionCodigo} ${s.docenteNombre}`,
      ).includes(texto),
    );
  });

  protected readonly puedeEnviar = computed(
    () => this.seleccionadas().length > 0 && !this.superaLimite() && !this.enviando(),
  );

  protected readonly mensajeConfirmacion = computed(() => {
    const secciones = this.seleccionadas();
    const cursos = secciones.map((s) => `${s.cursoNombre} (${s.seccionCodigo})`).join(', ');
    const cantidad = secciones.length === 1 ? '1 sección' : `${secciones.length} secciones`;
    return `Te matricularás en ${cantidad} con ${this.creditosElegidos()} créditos: ${cursos}. ¿Deseas continuar?`;
  });

  constructor() {
    this.cargar();
  }

  /** Por qué no se puede elegir la sección, o null si sí se puede. */
  protected bloqueo(seccion: OfertaSeccion): string | null {
    if (seccion.matriculado) return 'Matriculado';
    if (this.cursosMatriculados().has(seccion.cursoId)) return 'Curso ya matriculado';
    if (seccion.disponibles === 0) return 'Sin cupos';
    return null;
  }

  protected elegida(seccion: OfertaSeccion): boolean {
    return this.elegidas().has(seccion.seccionId);
  }

  /** Marca o desmarca la sección. Si ya había otra del mismo curso, la reemplaza: una sección por curso. */
  protected alternar(seccion: OfertaSeccion): void {
    if (this.bloqueo(seccion)) return;
    this.elegidas.update((actuales) => {
      const nuevas = new Set(actuales);
      if (nuevas.has(seccion.seccionId)) {
        nuevas.delete(seccion.seccionId);
        return nuevas;
      }
      for (const otra of this.oferta()) {
        if (otra.cursoId === seccion.cursoId) nuevas.delete(otra.seccionId);
      }
      nuevas.add(seccion.seccionId);
      return nuevas;
    });
  }

  protected limpiar(): void {
    this.elegidas.set(new Set());
  }

  protected matricular(): void {
    const periodo = this.periodo();
    this.confirmando.set(false);
    if (!periodo || !this.puedeEnviar()) return;

    this.enviando.set(true);
    this.servicio.matricular([...this.elegidas()]).subscribe({
      next: (registradas) => {
        this.enviando.set(false);
        this.elegidas.set(new Set());
        const cantidad = registradas.length === 1 ? '1 sección' : `${registradas.length} secciones`;
        this.notificaciones.exito(
          `Te matriculaste en ${cantidad} (${sumarCreditos(registradas)} créditos).`,
        );
        this.cargarOferta(periodo.id);
      },
      error: (respuesta: HttpErrorResponse) => {
        this.enviando.set(false);
        // El interceptor ya muestra el mensaje de la API, salvo en los 400 (datos inválidos).
        if (respuesta.status === 400) {
          this.notificaciones.error(
            respuesta.error?.errores?.seccionIds ??
              respuesta.error?.detail ??
              'Revisa las secciones elegidas.',
          );
        }
        // Los cupos pudieron cambiar mientras el estudiante elegía: se recargan.
        this.cargarOferta(periodo.id);
      },
    });
  }

  protected retirar(): void {
    const seccion = this.retirando();
    const periodo = this.periodo();
    this.retirando.set(null);
    if (!seccion?.matriculaId || !periodo) return;

    this.enRetiro.set(true);
    this.servicio.retirar(seccion.matriculaId).subscribe({
      next: () => {
        this.enRetiro.set(false);
        this.notificaciones.exito(
          `Te retiraste de ${seccion.cursoNombre} (${seccion.seccionCodigo}).`,
        );
        this.cargarOferta(periodo.id);
      },
      error: () => {
        this.enRetiro.set(false);
        this.cargarOferta(periodo.id);
      },
    });
  }

  protected cargar(): void {
    this.estado.set('cargando');
    this.servicio.periodoVigente().subscribe({
      next: (periodo) => {
        this.periodo.set(periodo);
        this.cargarOferta(periodo.id);
      },
      error: (respuesta: HttpErrorResponse) =>
        this.estado.set(respuesta.status === 404 ? 'sin-periodo' : 'error'),
    });
  }

  private cargarOferta(periodoId: number): void {
    this.servicio.oferta(periodoId).subscribe({
      next: (oferta) => {
        this.oferta.set(
          [...oferta].sort(
            (a, b) =>
              a.cursoNombre.localeCompare(b.cursoNombre) ||
              a.seccionCodigo.localeCompare(b.seccionCodigo),
          ),
        );
        this.quitarElegidasNoDisponibles();
        this.estado.set('lista');
      },
      error: () => this.estado.set('error'),
    });
  }

  /** Tras recargar, descarta las secciones elegidas que ya no se pueden tomar (se llenaron, por ejemplo). */
  private quitarElegidasNoDisponibles(): void {
    const disponibles = new Set(
      this.oferta()
        .filter((s) => !this.bloqueo(s))
        .map((s) => s.seccionId),
    );
    this.elegidas.update((actuales) => new Set([...actuales].filter((id) => disponibles.has(id))));
  }
}
