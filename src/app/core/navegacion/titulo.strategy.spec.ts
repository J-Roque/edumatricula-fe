import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { TitleStrategy, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TituloStrategy } from './titulo.strategy';

describe('TituloStrategy', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'cursos', title: 'Cursos', children: [] },
          { path: 'sin-titulo', children: [] },
        ]),
        { provide: TitleStrategy, useClass: TituloStrategy },
      ],
    });
  });

  it('pone el título de la ruta seguido del nombre del sistema', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/cursos');
    expect(TestBed.inject(Title).getTitle()).toBe('Cursos · EduMatrícula');
  });

  it('si la ruta no tiene título, deja solo el nombre del sistema', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/sin-titulo');
    expect(TestBed.inject(Title).getTitle()).toBe('EduMatrícula');
  });
});
