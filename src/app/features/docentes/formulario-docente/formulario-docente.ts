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
import { DatosDocente, Docente } from '../docente';
import { DocentesService } from '../docentes.service';

type CampoFormulario = keyof DatosDocente;

const MENSAJES: Partial<Record<CampoFormulario, Record<string, string>>> = {
  nombres: { required: 'Ingresa los nombres' },
  apellidos: { required: 'Ingresa los apellidos' },
  especialidad: { required: 'Ingresa la especialidad' },
  correo: { required: 'Ingresa el correo institucional', email: 'El correo no tiene un formato válido' },
  telefono: { required: 'Ingresa el teléfono', pattern: 'El teléfono debe tener entre 7 y 9 dígitos' },
  correo_per: { required: 'Ingresa el correo personal', email: 'El correo no tiene un formato válido' },
  passwordInicial: { minlength: 'La contraseña debe tener al menos 8 caracteres' },
};

@Component({
  selector: 'app-formulario-docente',
  imports: [ReactiveFormsModule, Campo, Icono],
  templateUrl: './formulario-docente.html',
  styleUrl: './formulario-docente.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormularioDocente {
  private readonly servicio = inject(DocentesService);

  readonly abierto = input(false);
  readonly docente = input<Docente | null>(null);
  readonly especialidades = input<string[]>([]);

  readonly guardado = output<Docente>();
  readonly cancelado = output<void>();

  protected readonly editando = computed(() => this.docente() !== null);
  protected readonly enviando = signal(false);
  private readonly erroresApi = signal<Partial<Record<CampoFormulario, string>>>({});

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    nombres: ['', Validators.required],
    apellidos: ['', Validators.required],
    especialidad: ['', Validators.required],
    correo: ['', [Validators.required, Validators.email]],
    telefono: ['', [Validators.required, Validators.pattern(/^\d{7,9}$/)]],
    correo_per: ['', [Validators.required, Validators.email]],
    passwordInicial: ['', Validators.minLength(8)],
  });

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    effect(() => {
      const dialogo = this.dialogo().nativeElement;
      if (this.abierto() && !dialogo.open) {
        this.preparar(this.docente());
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
    const limpios: DatosDocente = {
      nombres: datos.nombres.trim(),
      apellidos: datos.apellidos.trim(),
      especialidad: datos.especialidad.trim(),
      correo: datos.correo.trim(),
      telefono: datos.telefono.trim(),
      correo_per: datos.correo_per.trim(),
    };
    const actual = this.docente();
    const peticion = actual
      ? this.servicio.actualizar(actual.id, limpios)
      : this.servicio.registrar(passwordInicial ? { ...limpios, passwordInicial } : limpios);

    this.enviando.set(true);
    this.erroresApi.set({});
    peticion.subscribe({
      next: (docente) => {
        this.enviando.set(false);
        this.guardado.emit(docente);
      },
      error: (respuesta: HttpErrorResponse) => {
        this.enviando.set(false);
        if (respuesta.status === 400 && respuesta.error?.errores) {
          this.erroresApi.set(respuesta.error.errores);
        } else if (respuesta.status === 409 && respuesta.error?.detail) {
          this.erroresApi.set({ correo: respuesta.error.detail });
        }
      },
    });
  }

  protected cancelar(evento?: Event): void {
    evento?.preventDefault();
    this.cancelado.emit();
  }

  private preparar(docente: Docente | null): void {
    this.erroresApi.set({});
    this.formulario.reset({
      nombres: docente?.nombres ?? '',
      apellidos: docente?.apellidos ?? '',
      especialidad: docente?.especialidad ?? '',
      correo: docente?.correo ?? '',
      telefono: docente?.telefono ?? '',
      correo_per: docente?.correo_per ?? '',
      passwordInicial: '',
    });
  }
}
