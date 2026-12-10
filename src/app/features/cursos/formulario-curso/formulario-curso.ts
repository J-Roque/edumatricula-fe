import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, concatMap, defaultIfEmpty, from, last } from 'rxjs';
import { Campo } from '../../../shared/ui/campo/campo';
import { Icono } from '../../../shared/ui/icono/icono';
import { Curso, DatosCurso } from '../curso';
import { CursosService } from '../cursos.service';

type CampoFormulario = keyof DatosCurso;

const MENSAJES: Record<CampoFormulario, Record<string, string>> = {
  codigo: { required: 'Ingresa el código del curso' },
  nombre: { required: 'Ingresa el nombre del curso' },
  creditos: { required: 'Ingresa los créditos', min: 'Los créditos deben ser mayores que 0' },
};

@Component({
  selector: 'app-formulario-curso',
  imports: [ReactiveFormsModule, Campo, Icono],
  templateUrl: './formulario-curso.html',
  styleUrl: './formulario-curso.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormularioCurso {
  private readonly servicio = inject(CursosService);

  readonly abierto = input(false);
  readonly curso = input<Curso | null>(null);
  readonly cursos = input<Curso[]>([]);

  readonly guardado = output<Curso>();
  readonly cancelado = output<void>();

  protected readonly editando = computed(() => this.curso() !== null);
  protected readonly enviando = signal(false);
  protected readonly seleccionados = signal<Set<number>>(new Set());
  private readonly erroresApi = signal<Partial<Record<CampoFormulario, string>>>({});
  private readonly guardadoParcial = signal<Curso | null>(null);

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    codigo: ['', Validators.required],
    nombre: ['', Validators.required],
    creditos: [3, [Validators.required, Validators.min(1)]],
  });

  protected readonly asignados = computed(
    () => new Set((this.curso()?.prerrequisitos ?? []).map((p) => p.id)),
  );

  protected readonly opciones = computed(() => {
    const propio = this.curso()?.id;
    return this.cursos()
      .filter((c) => c.id !== propio && (c.activo || this.asignados().has(c.id)))
      .sort((a, b) => a.codigo.localeCompare(b.codigo));
  });

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    effect(() => {
      const dialogo = this.dialogo().nativeElement;
      if (this.abierto() && !dialogo.open) {
        this.preparar(this.curso());
        dialogo.showModal();
      } else if (!this.abierto() && dialogo.open) {
        dialogo.close();
      }
    });
  }

  protected errorDe(campo: CampoFormulario): string | null {
    const control = this.formulario.controls[campo];
    if (control.touched && control.errors) {
      const clave = Object.keys(control.errors)[0];
      return MENSAJES[campo][clave] ?? 'Revisa este dato';
    }
    return this.erroresApi()[campo] ?? null;
  }

  protected marcado(id: number): boolean {
    return this.asignados().has(id) || this.seleccionados().has(id);
  }

  protected alternar(id: number): void {
    this.seleccionados.update((actual) => {
      const nuevo = new Set(actual);
      if (nuevo.has(id)) {
        nuevo.delete(id);
      } else {
        nuevo.add(id);
      }
      return nuevo;
    });
  }

  protected guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const datos = this.formulario.getRawValue();
    const limpios: DatosCurso = {
      codigo: datos.codigo.trim().toUpperCase(),
      nombre: datos.nombre.trim(),
      creditos: Number(datos.creditos),
    };
    const existente = this.guardadoParcial() ?? this.curso();
    const peticion = existente
      ? this.servicio.actualizar(existente.id, limpios)
      : this.servicio.registrar(limpios);

    this.enviando.set(true);
    this.erroresApi.set({});
    peticion.subscribe({
      next: (curso) => {
        this.guardadoParcial.set(curso);
        this.asignarPrerrequisitos(curso).subscribe({
          next: (final) => {
            this.enviando.set(false);
            this.guardado.emit(final);
          },
          error: () => this.enviando.set(false),
        });
      },
      error: (respuesta: HttpErrorResponse) => {
        this.enviando.set(false);
        if (respuesta.status === 400 && respuesta.error?.errores) {
          this.erroresApi.set(respuesta.error.errores);
        } else if (respuesta.status === 409 && respuesta.error?.detail) {
          this.erroresApi.set({ codigo: respuesta.error.detail });
        } else if (respuesta.status === 422 && respuesta.error?.detail) {
          this.erroresApi.set({ creditos: respuesta.error.detail });
        }
      },
    });
  }

  protected cancelar(evento?: Event): void {
    evento?.preventDefault();
    const parcial = this.guardadoParcial();
    if (parcial) {
      this.guardado.emit(parcial);
      return;
    }
    this.cancelado.emit();
  }

  private asignarPrerrequisitos(curso: Curso): Observable<Curso> {
    const yaTiene = new Set(curso.prerrequisitos.map((p) => p.id));
    const pendientes = [...this.seleccionados()].filter((id) => !yaTiene.has(id));
    return from(pendientes).pipe(
      concatMap((id) => this.servicio.asignarPrerrequisito(curso.id, id)),
      defaultIfEmpty(curso),
      last(),
    );
  }

  private preparar(curso: Curso | null): void {
    this.erroresApi.set({});
    this.guardadoParcial.set(null);
    this.seleccionados.set(new Set());
    this.formulario.reset({
      codigo: curso?.codigo ?? '',
      nombre: curso?.nombre ?? '',
      creditos: curso?.creditos ?? 3,
    });
  }
}
