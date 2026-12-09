import { TestBed } from '@angular/core/testing';
import { DURACION_AVISO, NotificacionService } from './notificacion.service';

describe('NotificacionService', () => {
  let servicio: NotificacionService;

  beforeEach(() => {
    vi.useFakeTimers();
    servicio = TestBed.inject(NotificacionService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('agrega avisos con su tipo', () => {
    servicio.exito('Guardado');
    servicio.error('Falló');
    expect(servicio.notificaciones().map((aviso) => aviso.tipo)).toEqual(['exito', 'error']);
  });

  it('cierra un aviso a mano', () => {
    servicio.info('Hola');
    servicio.cerrar(servicio.notificaciones()[0].id);
    expect(servicio.notificaciones()).toEqual([]);
  });

  it('los avisos desaparecen solos y los errores duran más', () => {
    servicio.exito('Guardado');
    servicio.error('Falló');

    vi.advanceTimersByTime(DURACION_AVISO.exito);
    expect(servicio.notificaciones().map((aviso) => aviso.mensaje)).toEqual(['Falló']);

    vi.advanceTimersByTime(DURACION_AVISO.error - DURACION_AVISO.exito);
    expect(servicio.notificaciones()).toEqual([]);
  });
});
