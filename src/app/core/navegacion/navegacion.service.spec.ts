import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../auth/auth.service';
import { Rol } from '../modelos/rol';
import { MENU_POR_ROL } from './menu';
import { NavegacionService } from './navegacion.service';

describe('NavegacionService', () => {
  const rol = signal<Rol | null>(null);
  let servicio: NavegacionService;

  beforeEach(() => {
    rol.set(null);
    TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: { rol } }] });
    servicio = TestBed.inject(NavegacionService);
  });

  it('arma el menú según el rol de la sesión', () => {
    expect(servicio.opciones()).toEqual([]);
    rol.set('ESTUDIANTE');
    expect(servicio.opciones().map((opcion) => opcion.etiqueta)).toEqual([
      'Inicio',
      'Matrícula',
      'Mi horario',
      'Mis notas',
    ]);
  });

  it('en escritorio alterna el menú angosto y en pantallas pequeñas el panel', () => {
    servicio.alternarMenu(true);
    expect(servicio.angosto()).toBe(true);
    expect(servicio.abierto()).toBe(false);

    servicio.alternarMenu(false);
    expect(servicio.abierto()).toBe(true);
    servicio.cerrarMenu();
    expect(servicio.abierto()).toBe(false);
  });

  it('cada rol empieza en Inicio y no repite rutas', () => {
    for (const opciones of Object.values(MENU_POR_ROL)) {
      expect(opciones[0].ruta).toBe('/inicio');
      expect(new Set(opciones.map((opcion) => opcion.ruta)).size).toBe(opciones.length);
    }
  });
});
