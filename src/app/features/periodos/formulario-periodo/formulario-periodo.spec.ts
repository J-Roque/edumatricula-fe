import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { Periodo } from '../periodo';
import { FormularioPeriodo } from './formulario-periodo';

const url = `${environment.apiUrl}/periodos`;

describe('FormularioPeriodo', () => {
  let fixture: ComponentFixture<FormularioPeriodo>;
  let http: HttpTestingController;
  let html: HTMLElement;

  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
    };
  });

  function escribir(id: string, valor: string): void {
    const input = html.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  function llenar(inicio: string, fin: string, retiro: string): void {
    escribir('per-codigo', '2027-ii');
    escribir('per-inicio', inicio);
    escribir('per-fin', fin);
    escribir('per-retiro', retiro);
  }

  async function enviar(): Promise<void> {
    html.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(FormularioPeriodo);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    fixture.componentRef.setInput('abierto', true);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('no crea el periodo si el fin de la matrícula no es posterior a su inicio (CA04.1)', async () => {
    llenar('2027-07-10', '2027-07-10', '2027-08-01');
    await enviar();

    http.expectNone(url);
    expect(html.textContent).toContain('El fin de la matrícula debe ser posterior a su inicio');
  });

  it('no acepta un fin de retiro anterior al inicio de la matrícula', async () => {
    llenar('2027-07-10', '2027-08-10', '2027-07-01');
    await enviar();

    http.expectNone(url);
    expect(html.textContent).toContain(
      'El fin del retiro no puede ser anterior al inicio de la matrícula',
    );
  });

  it('crea el periodo con fechas válidas y el código en mayúsculas', async () => {
    let guardado: Periodo | undefined;
    fixture.componentInstance.guardado.subscribe((p) => (guardado = p));
    llenar('2027-07-01', '2027-08-15', '2027-09-15');
    await enviar();

    const peticion = http.expectOne({ method: 'POST', url });
    expect(peticion.request.body).toEqual({
      codigo: '2027-II',
      inicioMatricula: '2027-07-01',
      finMatricula: '2027-08-15',
      finRetiro: '2027-09-15',
      maxCreditos: 22,
    });
    const creado: Periodo = { id: 5, ...peticion.request.body, estado: 'ABIERTO' };
    peticion.flush(creado);
    expect(guardado).toEqual(creado);
  });

  it('muestra junto al código el rechazo por periodo repetido', async () => {
    llenar('2027-07-01', '2027-08-15', '2027-09-15');
    await enviar();

    http
      .expectOne(url)
      .flush(
        { detail: 'Ya existe un periodo con el código 2027-II' },
        { status: 409, statusText: 'Conflict' },
      );
    await fixture.whenStable();

    const campo = html.querySelector('#per-codigo')!.closest('app-campo')!;
    expect(campo.textContent).toContain('Ya existe un periodo con el código 2027-II');
  });
  it('se cierra con la X, con Cancelar o con Escape', async () => {
    const cancelado = vi.fn();
    fixture.componentInstance.cancelado.subscribe(cancelado);
    await fixture.whenStable();
    const dialogo = html.querySelector<HTMLDialogElement>('dialog')!;

    html.querySelector<HTMLButtonElement>('[aria-label="Cerrar"]')!.click();
    [...html.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => b.textContent?.trim() === 'Cancelar')!
      .click();
    const escape = new Event('cancel', { cancelable: true });
    dialogo.dispatchEvent(escape);

    expect(cancelado).toHaveBeenCalledTimes(3);
    expect(escape.defaultPrevented).toBe(true);
    fixture.componentRef.setInput('abierto', false);
    await fixture.whenStable();
    expect(dialogo.open).toBe(false);
  });

  it('muestra junto a cada fecha los rechazos de la API', async () => {
    llenar('2027-07-01', '2027-08-15', '2027-09-15');

    await enviar();
    http
      .expectOne(url)
      .flush(
        { detail: 'Datos inválidos', errores: { maxCreditos: 'Debe ser al menos 12' } },
        { status: 400, statusText: 'Bad Request' },
      );
    await fixture.whenStable();
    expect(html.querySelector('#per-creditos')!.closest('app-campo')!.textContent).toContain(
      'Debe ser al menos 12',
    );

    await enviar();
    http
      .expectOne(url)
      .flush(
        { detail: 'El fin de retiro debe ser posterior' },
        { status: 422, statusText: 'Unprocessable Content' },
      );
    await fixture.whenStable();
    expect(html.querySelector('#per-retiro')!.closest('app-campo')!.textContent).toContain(
      'El fin de retiro debe ser posterior',
    );

    await enviar();
    http
      .expectOne(url)
      .flush(
        { detail: 'Las fechas se cruzan con el periodo 2027-I' },
        { status: 422, statusText: 'Unprocessable Content' },
      );
    await fixture.whenStable();
    expect(html.querySelector('#per-fin')!.closest('app-campo')!.textContent).toContain(
      'Las fechas se cruzan con el periodo 2027-I',
    );

    await enviar();
    http.expectOne(url).flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(html.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
  });
});
