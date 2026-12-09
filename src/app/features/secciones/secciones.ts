import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Docente } from '../docentes/docente';
import { DocentesService } from '../docentes/docentes.service';
import { Periodo } from '../periodos/periodo';
import { PeriodosService } from '../periodos/periodos.service';
import { Icono } from '../../shared/ui/icono/icono';
import { Insignia } from '../../shared/ui/insignia/insignia';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { Tarjeta } from '../../shared/ui/tarjeta/tarjeta';
import { FormularioSeccion } from './formulario-seccion/formulario-seccion';
import { CursoOpcion, Seccion, formatearBloque } from './seccion';
import { SeccionesService } from './secciones.service';

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

@Component({
  selector: 'app-secciones',
  imports: [FormularioSeccion, Icono, Insignia, Tarjeta],
  templateUrl: './secciones.html',
  styleUrl: './secciones.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Secciones {
  private readonly servicio = inject(SeccionesService);
  private readonly periodosServicio = inject(PeriodosService);
  private readonly docentesServicio = inject(DocentesService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly periodos = signal<Periodo[]>([]);
  protected readonly periodoId = signal<number | null>(null);
  protected readonly secciones = signal<Seccion[]>([]);
  protected readonly cursos = signal<CursoOpcion[]>([]);
  protected readonly docentes = signal<Docente[]>([]);
  protected readonly cargando = signal(true);
  protected readonly busqueda = signal('');

  protected readonly formularioAbierto = signal(false);
  protected readonly enEdicion = signal<Seccion | null>(null);
  protected readonly formatearBloque = formatearBloque;

  protected readonly periodo = computed(
    () => this.periodos().find((p) => p.id === this.periodoId()) ?? null,
  );
  protected readonly periodoAbierto = computed(() => this.periodo()?.estado === 'ABIERTO');

  protected readonly vacantesTotales = computed(() =>
    this.secciones().reduce((suma, s) => suma + s.vacantes, 0),
  );

  protected readonly filtradas = computed(() => {
    const texto = normalizar(this.busqueda().trim());
    if (!texto) return this.secciones();
    return this.secciones().filter((s) =>
      normalizar(`${s.codigo} ${s.cursoCodigo} ${s.cursoNombre} ${s.docenteNombre}`).includes(
        texto,
      ),
    );
  });

  constructor() {
    this.servicio.cursos().subscribe((lista) => this.cursos.set(lista));
    this.docentesServicio.listar().subscribe((lista) => this.docentes.set(lista));
    this.periodosServicio.listar().subscribe({
      next: (lista) => {
        const ordenados = [...lista].sort((a, b) =>
          b.inicioMatricula.localeCompare(a.inicioMatricula),
        );
        this.periodos.set(ordenados);
        const pedido = Number(this.ruta.snapshot.queryParamMap.get('periodo'));
        const inicial =
          ordenados.find((p) => p.id === pedido) ??
          ordenados.find((p) => p.estado === 'ABIERTO') ??
          ordenados[0];
        if (inicial) {
          this.elegirPeriodo(inicial.id);
        } else {
          this.cargando.set(false);
        }
      },
      error: () => this.cargando.set(false),
    });
  }

  protected elegirPeriodo(id: number): void {
    this.periodoId.set(id);
    this.busqueda.set('');
    this.cargando.set(true);
    this.secciones.set([]);
    this.router.navigate([], { queryParams: { periodo: id }, replaceUrl: true });
    this.servicio.listar(id).subscribe({
      next: (lista) => {
        this.secciones.set([...lista].sort((a, b) => a.codigo.localeCompare(b.codigo)));
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  protected nueva(): void {
    this.enEdicion.set(null);
    this.formularioAbierto.set(true);
  }

  protected editar(seccion: Seccion): void {
    this.enEdicion.set(seccion);
    this.formularioAbierto.set(true);
  }

  protected guardada(seccion: Seccion): void {
    const editada = this.enEdicion() !== null;
    this.formularioAbierto.set(false);
    this.secciones.update((lista) =>
      (lista.some((s) => s.id === seccion.id)
        ? lista.map((s) => (s.id === seccion.id ? seccion : s))
        : [...lista, seccion]
      ).sort((a, b) => a.codigo.localeCompare(b.codigo)),
    );
    this.notificaciones.exito(
      editada
        ? `Se actualizó la sección ${seccion.codigo}.`
        : `Se creó la sección ${seccion.codigo} de ${seccion.cursoNombre}. Ya aparece en la oferta del periodo.`,
    );
  }
}
