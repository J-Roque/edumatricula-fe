import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Campo } from '../../shared/ui/campo/campo';
import { Icono } from '../../shared/ui/icono/icono';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, Campo, Icono],
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    correo: ['', [Validators.required, Validators.email]],
    contrasena: ['', Validators.required],
  });
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected errorDe(campo: 'correo' | 'contrasena'): string | null {
    const control = this.formulario.controls[campo];
    if (!control.touched || control.valid) {
      return null;
    }
    if (control.hasError('email')) {
      return 'El correo no tiene un formato válido';
    }
    return campo === 'correo' ? 'Ingresa tu correo' : 'Ingresa tu contraseña';
  }

  protected ingresar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { correo, contrasena } = this.formulario.getRawValue();
    this.enviando.set(true);
    this.error.set(null);

    this.auth.iniciarSesion(correo.trim(), contrasena).subscribe({
      next: () => void this.router.navigateByUrl('/inicio'),
      error: (respuesta: HttpErrorResponse) => {
        this.enviando.set(false);
        this.error.set(this.mensajeDeError(respuesta));
      },
    });
  }

  private mensajeDeError(respuesta: HttpErrorResponse): string {
    if (respuesta.status === 0) {
      return 'No se pudo conectar con el servidor. Inténtalo más tarde.';
    }
    if (respuesta.status === 401 || respuesta.status === 400) {
      return respuesta.error?.detail ?? 'Correo o contraseña incorrectos';
    }
    return 'Ocurrió un error inesperado. Inténtalo más tarde.';
  }
}
