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
import { Campo } from '../../../shared/ui/campo/campo';
import { Icono } from '../../../shared/ui/icono/icono';
import { DatosEstudiante, Estudiante } from '../estudiante';
import { EstudiantesService } from '../estudiantes.service';

type CampoFormulario = keyof DatosEstudiante;

const MENSAJES: Partial<Record<CampoFormulario, Record<string, string>>> = {
  nombres: { required: 'Ingresa los nombres' },
  apellidos: { required: 'Ingresa los apellidos' },
  dni: { required: 'Ingresa el DNI', pattern: 'El DNI debe tener 8 dígitos' },
  correo: { required: 'Ingresa el correo institucional', email: 'El correo no tiene un formato válido' },
  carrera: { required: 'Ingresa la carrera' },
  telefono: { required: 'Ingresa el teléfono', pattern: 'El teléfono debe tener entre 7 y 9 dígitos' },
  correo_per: { required: 'Ingresa el correo personal', email: 'El correo no tiene un formato válido' },
  passwordInicial: { minlength: 'La contraseña debe tener al menos 8 caracteres' },
};

@Component({
  selector: 'app-formulario-estudiante',
  imports: [ReactiveFormsModule, Campo, Icono],
  templateUrl: './formulario-estudiante.html',
  styleUrl: './formulario-estudiante.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormularioEstudiante {
  private readonly servicio = inject(EstudiantesService);

  readonly abierto = input(false);
  readonly estudiante = input<Estudiante | null>(null);
  readonly carreras = input<string[]>([]);

  readonly guardado = output<Estudiante>();
  readonly cancelado = output<void>();

  protected readonly editando = computed(() => this.estudiante() !== null);
  protected readonly enviando = signal(false);
  private readonly erroresApi = signal<Partial<Record<CampoFormulario, string>>>({});

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    nombres: ['', Validators.required],
    apellidos: ['', Validators.required],
    dni: ['', [Validators.required, Validators.pattern(/^\d{8}$/)]],
    correo: ['', [Validators.required, Validators.email]],
    carrera: ['', Validators.required],
    telefono: ['', [Validators.required, Validators.pattern(/^\d{7,9}$/)]],
    correo_per: ['', [Validators.required, Validators.email]],
    passwordInicial: ['', Validators.minLength(8)],
  });

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    effect(() => {
      const dialogo = this.dialogo().nativeElement;
      if (this.abierto() && !dialogo.open) {
        this.preparar(this.estudiante());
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
      return MENSAJES[campo]?.[clave] ?? 'Revisa este dato';
    }
    return this.erroresApi()[campo] ?? null;
  }

  protected guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { passwordInicial, ...datos } = this.formulario.getRawValue();
    const limpios: DatosEstudiante = {
      nombres: datos.nombres.trim(),
      apellidos: datos.apellidos.trim(),
      dni: datos.dni.trim(),
      correo: datos.correo.trim(),
      carrera: datos.carrera.trim(),
      telefono: datos.telefono.trim(),
      correo_per: datos.correo_per.trim(),
    };
    const actual = this.estudiante();
    const peticion = actual
      ? this.servicio.actualizar(actual.id, limpios)
      : this.servicio.registrar(passwordInicial ? { ...limpios, passwordInicial } : limpios);

    this.enviando.set(true);
    this.erroresApi.set({});
    peticion.subscribe({
      next: (estudiante) => {
        this.enviando.set(false);
        this.guardado.emit(estudiante);
      },
      error: (respuesta: HttpErrorResponse) => {
        this.enviando.set(false);
        if (respuesta.status === 400 && respuesta.error?.errores) {
          this.erroresApi.set(respuesta.error.errores);
        } else if (respuesta.status === 409 && respuesta.error?.detail) {
          const detalle: string = respuesta.error.detail;
          this.erroresApi.set(/DNI/i.test(detalle) ? { dni: detalle } : { correo: detalle });
        }
      },
    });
  }

  protected cancelar(evento?: Event): void {
    evento?.preventDefault();
    this.cancelado.emit();
  }

  private preparar(estudiante: Estudiante | null): void {
    this.erroresApi.set({});
    this.formulario.reset({
      nombres: estudiante?.nombres ?? '',
      apellidos: estudiante?.apellidos ?? '',
      dni: estudiante?.dni ?? '',
      correo: estudiante?.correo ?? '',
      carrera: estudiante?.carrera ?? '',
      telefono: estudiante?.telefono ?? '',
      correo_per: estudiante?.correo_per ?? '',
      passwordInicial: '',
    });
  }
}
