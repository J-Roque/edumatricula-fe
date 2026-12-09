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
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Docente } from '../../docentes/docente';
import { Campo } from '../../../shared/ui/campo/campo';
import { Icono } from '../../../shared/ui/icono/icono';
import { BloqueHorario, CursoOpcion, DIAS, DatosSeccion, DiaSemana, Seccion } from '../seccion';
import { SeccionesService } from '../secciones.service';

type CampoFormulario = 'cursoId' | 'docenteId' | 'codigo' | 'vacantes' | 'aula' | 'horarios';

const MENSAJES: Partial<Record<CampoFormulario, Record<string, string>>> = {
  cursoId: { required: 'Elige el curso' },
  docenteId: { required: 'Elige el docente' },
  codigo: { required: 'Ingresa el código de la sección' },
  vacantes: { required: 'Ingresa las vacantes', min: 'Las vacantes deben ser mayores que 0' },
};

function horaFinPosterior(bloque: AbstractControl): ValidationErrors | null {
  const { horaInicio, horaFin } = bloque.value as BloqueHorario;
  return horaInicio && horaFin && horaFin <= horaInicio ? { horaFin: true } : null;
}

@Component({
  selector: 'app-formulario-seccion',
  imports: [ReactiveFormsModule, Campo, Icono],
  templateUrl: './formulario-seccion.html',
  styleUrl: './formulario-seccion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormularioSeccion {
  private readonly servicio = inject(SeccionesService);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly abierto = input(false);
  readonly seccion = input<Seccion | null>(null);
  readonly periodoId = input<number | null>(null);
  readonly cursos = input<CursoOpcion[]>([]);
  readonly docentes = input<Docente[]>([]);

  readonly guardado = output<Seccion>();
  readonly cancelado = output<void>();

  protected readonly dias = DIAS;
  protected readonly editando = computed(() => this.seccion() !== null);
  protected readonly enviando = signal(false);
  protected readonly intentoGuardar = signal(false);
  private readonly erroresApi = signal<Partial<Record<CampoFormulario, string>>>({});

  protected readonly cursosActivos = computed(() => {
    const actual = this.seccion()?.cursoId;
    return this.cursos()
      .filter((c) => c.activo || c.id === actual)
      .sort((a, b) => a.codigo.localeCompare(b.codigo));
  });

  protected readonly docentesActivos = computed(() => {
    const actual = this.seccion()?.docenteId;
    return this.docentes()
      .filter((d) => d.activo || d.id === actual)
      .sort((a, b) => a.apellidos.localeCompare(b.apellidos));
  });

  protected readonly formulario = this.fb.group({
    cursoId: [0, Validators.min(1)],
    docenteId: [0, Validators.min(1)],
    codigo: ['', Validators.required],
    vacantes: [30, [Validators.required, Validators.min(1)]],
    aula: [''],
    horarios: this.fb.array([this.nuevoBloque()]),
  });

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    effect(() => {
      const dialogo = this.dialogo().nativeElement;
      if (this.abierto() && !dialogo.open) {
        this.preparar(this.seccion());
        dialogo.showModal();
      } else if (!this.abierto() && dialogo.open) {
        dialogo.close();
      }
    });
  }

  protected get bloques() {
    return this.formulario.controls.horarios;
  }

  protected errorDe(campo: CampoFormulario): string | null {
    if (campo !== 'horarios') {
      const control = this.formulario.controls[campo];
      if (control.touched && control.errors) {
        if (control.errors['min'] && (campo === 'cursoId' || campo === 'docenteId')) {
          return MENSAJES[campo]!['required'];
        }
        const clave = Object.keys(control.errors)[0];
        return MENSAJES[campo]?.[clave] ?? 'Revisa este dato';
      }
    }
    return this.erroresApi()[campo] ?? null;
  }

  protected errorBloque(indice: number): string | null {
    const bloque = this.bloques.at(indice);
    if (!bloque.touched && !this.intentoGuardar()) return null;
    if (bloque.controls.horaInicio.invalid || bloque.controls.horaFin.invalid)
      return 'Completa las horas';
    if (bloque.errors?.['horaFin']) return 'La hora de fin debe ser posterior a la de inicio';
    return null;
  }

  protected agregarBloque(): void {
    const ultimo = this.bloques.at(this.bloques.length - 1)?.getRawValue();
    this.bloques.push(
      this.nuevoBloque(
        ultimo ? { ...ultimo, diaSemana: siguienteDia(ultimo.diaSemana) } : undefined,
      ),
    );
  }

  protected quitarBloque(indice: number): void {
    this.bloques.removeAt(indice);
  }

  protected guardar(): void {
    this.intentoGuardar.set(true);
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const periodoId = this.seccion()?.periodoId ?? this.periodoId();
    if (!periodoId) return;

    const datos = this.formulario.getRawValue();
    const limpios: DatosSeccion = {
      periodoId,
      cursoId: Number(datos.cursoId),
      docenteId: Number(datos.docenteId),
      codigo: datos.codigo.trim().toUpperCase(),
      vacantes: Number(datos.vacantes),
      aula: datos.aula.trim(),
      horarios: datos.horarios.map((b) => ({
        ...b,
        horaInicio: b.horaInicio.slice(0, 5),
        horaFin: b.horaFin.slice(0, 5),
      })),
    };
    const actual = this.seccion();
    const peticion = actual
      ? this.servicio.actualizar(actual.id, limpios)
      : this.servicio.crear(limpios);

    this.enviando.set(true);
    this.erroresApi.set({});
    peticion.subscribe({
      next: (seccion) => {
        this.enviando.set(false);
        this.guardado.emit(seccion);
      },
      error: (respuesta: HttpErrorResponse) => {
        this.enviando.set(false);
        const detalle: string | undefined = respuesta.error?.detail;
        if (respuesta.status === 400 && respuesta.error?.errores) {
          this.erroresApi.set(respuesta.error.errores);
        } else if (respuesta.status === 409 && detalle) {
          this.erroresApi.set({ codigo: detalle });
        } else if (respuesta.status === 422 && detalle) {
          this.erroresApi.set({ [campoDelRechazo(detalle)]: detalle });
        }
      },
    });
  }

  protected cancelar(evento?: Event): void {
    evento?.preventDefault();
    this.cancelado.emit();
  }

  private nuevoBloque(bloque?: BloqueHorario) {
    return this.fb.group(
      {
        diaSemana: [bloque?.diaSemana ?? ('LUNES' as DiaSemana)],
        horaInicio: [bloque?.horaInicio.slice(0, 5) ?? '08:00', Validators.required],
        horaFin: [bloque?.horaFin.slice(0, 5) ?? '10:00', Validators.required],
      },
      { validators: horaFinPosterior },
    );
  }

  private preparar(seccion: Seccion | null): void {
    this.erroresApi.set({});
    this.intentoGuardar.set(false);
    this.bloques.clear();
    for (const bloque of seccion?.horarios ?? [undefined]) {
      this.bloques.push(this.nuevoBloque(bloque));
    }
    this.formulario.reset({
      cursoId: seccion?.cursoId ?? 0,
      docenteId: seccion?.docenteId ?? 0,
      codigo: seccion?.codigo ?? '',
      vacantes: seccion?.vacantes ?? 30,
      aula: seccion?.aula ?? '',
    });
  }
}

function siguienteDia(dia: DiaSemana): DiaSemana {
  const indice = DIAS.findIndex((d) => d.valor === dia);
  return DIAS[(indice + 1) % DIAS.length].valor;
}

function campoDelRechazo(detalle: string): CampoFormulario {
  const texto = detalle.toLowerCase();
  if (texto.includes('docente')) return 'docenteId';
  if (texto.includes('curso')) return 'cursoId';
  return 'horarios';
}
