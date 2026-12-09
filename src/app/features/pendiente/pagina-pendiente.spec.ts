import { TestBed } from '@angular/core/testing';
import { PaginaPendiente } from './pagina-pendiente';

describe('PaginaPendiente', () => {
  it('muestra la tarea y el responsable', async () => {
    const fixture = TestBed.createComponent(PaginaPendiente);
    fixture.componentRef.setInput('titulo', 'Estudiantes');
    fixture.componentRef.setInput('tarea', 'T04');
    fixture.componentRef.setInput('responsable', 'Villafuerte');
    await fixture.whenStable();

    const texto = (fixture.nativeElement as HTMLElement).textContent;
    expect(texto).toContain('Estudiantes');
    expect(texto).toContain('T04');
    expect(texto).toContain('Villafuerte');
  });
});
