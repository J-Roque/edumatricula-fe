import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Icono } from '../../shared/ui/icono/icono';
import { Insignia } from '../../shared/ui/insignia/insignia';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { Paginador } from '../../shared/ui/paginador/paginador';
import { Tarjeta } from '../../shared/ui/tarjeta/tarjeta';
import { Curso } from './curso';
import { CursosService } from './cursos.service';
import { FormularioCurso } from './formulario-curso/formulario-curso';

const FILAS_POR_PAGINA = 10;

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

@Component({
  selector: 'app-cursos',
  imports: [FormularioCurso, Icono, Insignia, Paginador, Tarjeta],
  templateUrl: './cursos.html',
  styleUrl: './cursos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cursos {
  private readonly servicio = inject(CursosService);
  private readonly notificaciones = inject(NotificacionService);

  protected readonly cursos = signal<Curso[]>([]);
  protected readonly cargando = signal(true);
  protected readonly busqueda = signal('');
  protected readonly pagina = signal(1);
  protected readonly filasPorPagina = FILAS_POR_PAGINA;

  protected readonly formularioAbierto = signal(false);
  protected readonly enEdicion = signal<Curso | null>(null);

  protected readonly conPrerrequisitos = computed(
    () => this.cursos().filter((c) => c.prerrequisitos.length > 0).length,
  );

  protected readonly filtrados = computed(() => {
    const texto = normalizar(this.busqueda().trim());
    if (!texto) return this.cursos();
    return this.cursos().filter((c) => normalizar(`${c.codigo} ${c.nombre}`).includes(texto));
  });

  protected readonly filasVisibles = computed(() => {
    const inicio = (this.pagina() - 1) * FILAS_POR_PAGINA;
    return this.filtrados().slice(inicio, inicio + FILAS_POR_PAGINA);
  });

  constructor() {
    this.cargar();
  }

  protected buscar(texto: string): void {
    this.busqueda.set(texto);
    this.pagina.set(1);
  }

  protected nuevo(): void {
    this.enEdicion.set(null);
    this.formularioAbierto.set(true);
  }

  protected editar(curso: Curso): void {
    this.enEdicion.set(curso);
    this.formularioAbierto.set(true);
  }

  protected guardado(curso: Curso): void {
    const editado = this.enEdicion() !== null;
    this.formularioAbierto.set(false);
    this.reemplazar(curso);
    this.notificaciones.exito(
      editado
        ? `Se actualizó el curso ${curso.codigo} ${curso.nombre}.`
        : `Se registró el curso ${curso.codigo} ${curso.nombre}.`,
    );
  }

  private reemplazar(curso: Curso): void {
    this.cursos.update((lista) =>
      lista.some((c) => c.id === curso.id)
        ? lista.map((c) => (c.id === curso.id ? curso : c))
        : [curso, ...lista],
    );
  }

  private cargar(): void {
    this.servicio.listar().subscribe({
      next: (lista) => {
        this.cursos.set([...lista].sort((a, b) => a.codigo.localeCompare(b.codigo)));
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }
}
