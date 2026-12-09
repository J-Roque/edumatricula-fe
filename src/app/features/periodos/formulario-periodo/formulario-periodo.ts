import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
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
import { Campo } from '../../../shared/ui/campo/campo';
import { Icono } from '../../../shared/ui/icono/icono';
import { DatosPeriodo, Periodo } from '../periodo';
import { PeriodosService } from '../periodos.service';

type CampoFormulario = keyof DatosPeriodo;

const MENSAJES: Record<CampoFormulario, Record<string, string>> = {
  codigo: { required: 'Ingresa el código, por ejemplo 2027-I' },
  inicioMatricula: { required: 'Elige la fecha de inicio' },
  finMatricula: {
    required: 'Elige la fecha de fin',
    antesDelInicio: 'El fin de la matrícula debe ser posterior a su inicio',
  },
  finRetiro: {
    required: 'Elige hasta cuándo se puede retirar',
    antesDelInicio: 'El fin del retiro no puede ser anterior al inicio de la matrícula',
  },
  maxCreditos: {
    required: 'Ingresa el límite de créditos',
    min: 'El límite de créditos debe ser mayor que 0',
  },
};

function validarFechas(grupo: AbstractControl): ValidationErrors | null {
  const { inicioMatricula, finMatricula, finRetiro } = grupo.value as DatosPeriodo;
  const controles = (grupo as AbstractControl & { controls: Record<string, AbstractControl> })
    .controls;
  marcar(
    controles['finMatricula'],
    !!inicioMatricula && !!finMatricula && finMatricula <= inicioMatricula,
  );
  marcar(controles['finRetiro'], !!inicioMatricula && !!finRetiro && finRetiro < inicioMatricula);
  return null;
}

function marcar(control: AbstractControl, invalido: boolean): void {
  const { antesDelInicio, ...otros } = control.errors ?? {};
  const errores = invalido ? { ...otros, antesDelInicio: true } : otros;
  control.setErrors(Object.keys(errores).length ? errores : null, { emitEvent: false });
}

@Component({
  selector: 'app-formulario-periodo',
  imports: [ReactiveFormsModule, Campo, Icono],
  templateUrl: './formulario-periodo.html',
  styleUrl: './formulario-periodo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormularioPeriodo {
  private readonly servicio = inject(PeriodosService);

  readonly abierto = input(false);

  readonly guardado = output<Periodo>();
  readonly cancelado = output<void>();

  protected readonly enviando = signal(false);
  private readonly erroresApi = signal<Partial<Record<CampoFormulario, string>>>({});

  protected readonly formulario = inject(NonNullableFormBuilder).group(
    {
      codigo: ['', Validators.required],
      inicioMatricula: ['', Validators.required],
      finMatricula: ['', Validators.required],
      finRetiro: ['', Validators.required],
      maxCreditos: [22, [Validators.required, Validators.min(1)]],
    },
    { validators: validarFechas },
  );

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    effect(() => {
      const dialogo = this.dialogo().nativeElement;
      if (this.abierto() && !dialogo.open) {
        this.preparar();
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

  protected guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const datos = this.formulario.getRawValue();
    this.enviando.set(true);
    this.erroresApi.set({});
    this.servicio
      .crear({
        ...datos,
        codigo: datos.codigo.trim().toUpperCase(),
        maxCreditos: Number(datos.maxCreditos),
      })
      .subscribe({
        next: (periodo) => {
          this.enviando.set(false);
          this.guardado.emit(periodo);
        },
        error: (respuesta: HttpErrorResponse) => {
          this.enviando.set(false);
          const detalle = respuesta.error?.detail;
          if (respuesta.status === 400 && respuesta.error?.errores) {
            this.erroresApi.set(respuesta.error.errores);
          } else if (respuesta.status === 409 && detalle) {
            this.erroresApi.set({ codigo: detalle });
          } else if (respuesta.status === 422 && detalle) {
            this.erroresApi.set(
              detalle.includes('retiro') ? { finRetiro: detalle } : { finMatricula: detalle },
            );
          }
        },
      });
  }

  protected cancelar(evento?: Event): void {
    evento?.preventDefault();
    this.cancelado.emit();
  }

  private preparar(): void {
    this.erroresApi.set({});
    this.formulario.reset({
      codigo: '',
      inicioMatricula: '',
      finMatricula: '',
      finRetiro: '',
      maxCreditos: 22,
    });
  }
}
