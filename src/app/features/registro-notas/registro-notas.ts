import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { Seccion, formatearBloque } from '../secciones/seccion';
import { Icono } from '../../shared/ui/icono/icono';
import { Insignia } from '../../shared/ui/insignia/insignia';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { Tarjeta } from '../../shared/ui/tarjeta/tarjeta';
import { DatosNota, NotasSeccion, claveNota, validarNota } from './notas-seccion';
import { RegistroNotasService } from './registro-notas.service';

interface FilaEvaluacion {
  nombre: string;
  peso: string;
}

const EVALUACIONES_SUGERIDAS: FilaEvaluacion[] = [
  { nombre: 'Evaluación parcial', peso: '30' },
  { nombre: 'Trabajo final', peso: '30' },
  { nombre: 'Evaluación final', peso: '40' },
];

function mensajeDeError(error: HttpErrorResponse): string | null {
  if (error.status !== 400) return null;
  const errores = error.error?.errores as Record<string, string> | undefined;
  return (
    (errores && Object.values(errores)[0]) ?? error.error?.detail ?? 'Revisa los datos enviados.'
  );
}

@Component({
  selector: 'app-registro-notas',
  imports: [Icono, Insignia, Tarjeta],
  templateUrl: './registro-notas.html',
  styleUrl: './registro-notas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistroNotas {
  private readonly servicio = inject(RegistroNotasService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly secciones = signal<Seccion[]>([]);
  protected readonly seccionId = signal<number | null>(null);
  protected readonly datos = signal<NotasSeccion | null>(null);
  protected readonly cargandoSecciones = signal(true);
  protected readonly cargandoNotas = signal(false);
  protected readonly enviando = signal(false);
  protected readonly errorServidor = signal<string | null>(null);

  protected readonly filas = signal<FilaEvaluacion[]>(
    EVALUACIONES_SUGERIDAS.map((f) => ({ ...f })),
  );
  protected readonly valores = signal<Record<string, string>>({});
  protected readonly formatearBloque = formatearBloque;
  protected readonly clave = claveNota;

  protected readonly seccion = computed(
    () => this.secciones().find((s) => s.id === this.seccionId()) ?? null,
  );

  protected readonly sumaPesos = computed(() =>
    this.filas().reduce((suma, fila) => suma + (Number(fila.peso) || 0), 0),
  );

  protected readonly evaluacionesValidas = computed(
    () =>
      this.filas().length > 0 &&
      this.filas().every((f) => f.nombre.trim() !== '' && Number(f.peso) > 0) &&
      Math.abs(this.sumaPesos() - 100) < 0.001,
  );

  protected readonly errores = computed(() => {
    const resultado: Record<string, string> = {};
    for (const [clave, texto] of Object.entries(this.valores())) {
      const error = validarNota(texto);
      if (error) resultado[clave] = error;
    }
    return resultado;
  });

  protected readonly hayErrores = computed(() => Object.keys(this.errores()).length > 0);

  protected readonly cambios = computed<DatosNota[]>(() => {
    const datos = this.datos();
    if (!datos) return [];
    const guardadas = new Map(
      datos.notas.map((n) => [claveNota(n.matriculaId, n.evaluacionId), Number(n.valor)]),
    );
    const lista: DatosNota[] = [];
    for (const estudiante of datos.estudiantes) {
      for (const evaluacion of datos.evaluaciones) {
        const clave = claveNota(estudiante.matriculaId, evaluacion.id);
        const texto = (this.valores()[clave] ?? '').trim();
        if (texto === '' || validarNota(texto)) continue;
        const valor = Number(texto);
        if (guardadas.get(clave) !== valor) {
          lista.push({ matriculaId: estudiante.matriculaId, evaluacionId: evaluacion.id, valor });
        }
      }
    }
    return lista;
  });

  protected readonly avance = computed(() => {
    const datos = this.datos();
    if (!datos) return { registradas: 0, total: 0 };
    return {
      registradas: datos.notas.length,
      total: datos.estudiantes.length * datos.evaluaciones.length,
    };
  });

  constructor() {
    this.servicio.misSecciones().subscribe({
      next: (lista) => {
        const ordenadas = [...lista].sort(
          (a, b) =>
            b.periodoCodigo.localeCompare(a.periodoCodigo) || a.codigo.localeCompare(b.codigo),
        );
        this.secciones.set(ordenadas);
        this.cargandoSecciones.set(false);
        const pedida = Number(this.ruta.snapshot.queryParamMap.get('seccion'));
        const inicial = ordenadas.find((s) => s.id === pedida) ?? ordenadas[0];
        if (inicial) this.elegirSeccion(inicial.id);
      },
      error: () => this.cargandoSecciones.set(false),
    });
  }

  protected elegirSeccion(id: number): void {
    this.seccionId.set(id);
    this.router.navigate([], { queryParams: { seccion: id }, replaceUrl: true });
    this.cargar(id);
  }

  private cargar(id: number, silencioso = false): void {
    if (!silencioso) {
      this.cargandoNotas.set(true);
      this.datos.set(null);
    }
    this.errorServidor.set(null);
    this.servicio.notas(id).subscribe({
      next: (datos) => {
        this.datos.set(datos);
        this.valores.set(
          Object.fromEntries(
            datos.notas.map((n) => [
              claveNota(n.matriculaId, n.evaluacionId),
              String(Number(n.valor)),
            ]),
          ),
        );
        this.filas.set(EVALUACIONES_SUGERIDAS.map((f) => ({ ...f })));
        this.cargandoNotas.set(false);
      },
      error: () => this.cargandoNotas.set(false),
    });
  }

  protected cambiarFila(indice: number, campo: keyof FilaEvaluacion, valor: string): void {
    this.filas.update((filas) =>
      filas.map((f, i) => (i === indice ? { ...f, [campo]: valor } : f)),
    );
  }

  protected agregarFila(): void {
    this.filas.update((filas) => [...filas, { nombre: '', peso: '' }]);
  }

  protected quitarFila(indice: number): void {
    this.filas.update((filas) => filas.filter((_, i) => i !== indice));
  }

  protected guardarEvaluaciones(): void {
    const id = this.seccionId();
    if (id === null || !this.evaluacionesValidas() || this.enviando()) return;
    this.enviando.set(true);
    this.errorServidor.set(null);
    const evaluaciones = this.filas().map((f) => ({
      nombre: f.nombre.trim(),
      peso: Number(f.peso),
    }));
    this.servicio.registrarEvaluaciones(id, evaluaciones).subscribe({
      next: () => {
        this.enviando.set(false);
        this.notificaciones.exito('Se guardaron las evaluaciones. Ya puedes registrar las notas.');
        this.cargar(id);
      },
      error: (error: HttpErrorResponse) => {
        this.enviando.set(false);
        this.errorServidor.set(mensajeDeError(error));
      },
    });
  }

  protected escribirNota(clave: string, texto: string): void {
    this.valores.update((valores) => ({ ...valores, [clave]: texto }));
  }

  protected guardarNotas(): void {
    const id = this.seccionId();
    const cambios = this.cambios();
    if (id === null || cambios.length === 0 || this.hayErrores() || this.enviando()) return;
    this.enviando.set(true);
    this.errorServidor.set(null);
    this.servicio.guardarNotas(id, cambios).subscribe({
      next: () => {
        this.enviando.set(false);
        this.notificaciones.exito(
          cambios.length === 1 ? 'Se guardó 1 nota.' : `Se guardaron ${cambios.length} notas.`,
        );
        this.cargar(id, true);
      },
      error: (error: HttpErrorResponse) => {
        this.enviando.set(false);
        this.errorServidor.set(mensajeDeError(error));
      },
    });
  }
}
