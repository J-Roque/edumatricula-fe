import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { MATRICULAS_EJEMPLO } from './datos-ejemplo';
import { Inicio } from './inicio';

describe('Inicio', () => {
  let fixture: ComponentFixture<Inicio>;
  let html: HTMLElement;

  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
    };
  });

  function filas(): string[] {
    return [...html.querySelectorAll('tbody tr')].map((fila) => fila.textContent ?? '');
  }

  function avisos(): string[] {
    return TestBed.inject(NotificacionService)
      .notificaciones()
      .map((aviso) => aviso.mensaje);
  }

  async function pulsar(boton: HTMLElement): Promise<void> {
    boton.click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(Inicio);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('muestra las últimas matrículas de 5 en 5 y cuántas están pendientes', async () => {
    expect(filas()).toHaveLength(5);
    expect(filas()[0]).toContain(MATRICULAS_EJEMPLO[0].estudiante);
    const pendientes = MATRICULAS_EJEMPLO.filter((m) => m.estado === 'PENDIENTE').length;
    expect(html.textContent).toContain(`${pendientes} pendientes`);

    await pulsar(html.querySelector<HTMLButtonElement>('[aria-label="Página siguiente"]')!);
    expect(filas()[0]).toContain(MATRICULAS_EJEMPLO[5].estudiante);
  });

  it('cambia el periodo y avisa que la exportación es de otra tarea', async () => {
    const anio = [...html.querySelectorAll<HTMLButtonElement>('[aria-label="Periodo"] button')].at(
      -1,
    )!;
    await pulsar(anio);
    expect(anio.getAttribute('aria-pressed')).toBe('true');

    const exportar = [...html.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('Exportar'),
    )!;
    await pulsar(exportar);
    expect(avisos()).toContain('La exportación a CSV se implementa en la tarea T26.');
  });

  it('pide confirmación antes de retirar y luego marca la matrícula como retirada', async () => {
    const primera = MATRICULAS_EJEMPLO[0];
    await pulsar(
      html.querySelector<HTMLButtonElement>(`[aria-label="Retirar a ${primera.estudiante}"]`)!,
    );
    expect(html.querySelector('dialog')?.textContent).toContain(
      `Se retirará a ${primera.estudiante}`,
    );

    await pulsar(html.querySelector<HTMLButtonElement>('.dialogo .boton--peligro')!);

    expect(filas()[0]).toContain('Retirada');
    expect(avisos()).toContain(`Se retiró a ${primera.estudiante} de ${primera.curso}.`);
  });
});
