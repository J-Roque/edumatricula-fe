import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Paginador } from './paginador';

describe('Paginador', () => {
  let fixture: ComponentFixture<Paginador>;
  let paginador: Paginador;

  async function crear(total: number, tamano: number): Promise<void> {
    fixture = TestBed.createComponent(Paginador);
    fixture.componentRef.setInput('total', total);
    fixture.componentRef.setInput('tamano', tamano);
    paginador = fixture.componentInstance;
    await fixture.whenStable();
  }

  it('calcula el total de páginas y el rango mostrado', async () => {
    await crear(12, 5);
    expect(paginador.totalPaginas()).toBe(3);
    expect(paginador.desde()).toBe(1);
    expect(paginador.hasta()).toBe(5);

    paginador.irA(3);
    expect(paginador.desde()).toBe(11);
    expect(paginador.hasta()).toBe(12);
  });

  it('no sale de los límites', async () => {
    await crear(12, 5);
    paginador.irA(0);
    expect(paginador.pagina()).toBe(1);
    paginador.irA(4);
    expect(paginador.pagina()).toBe(1);
  });

  it('sin registros muestra 0 a 0 y una sola página', async () => {
    await crear(0, 10);
    expect(paginador.totalPaginas()).toBe(1);
    expect(paginador.desde()).toBe(0);
    expect(paginador.hasta()).toBe(0);
  });

  it('el botón siguiente avanza y el anterior está deshabilitado en la primera página', async () => {
    await crear(12, 5);
    const html = fixture.nativeElement as HTMLElement;
    const anterior = html.querySelector<HTMLButtonElement>('[aria-label="Página anterior"]')!;
    const siguiente = html.querySelector<HTMLButtonElement>('[aria-label="Página siguiente"]')!;
    expect(anterior.disabled).toBe(true);

    siguiente.click();
    await fixture.whenStable();
    expect(paginador.pagina()).toBe(2);
    expect(html.textContent).toContain('2 de 3');
  });
});
