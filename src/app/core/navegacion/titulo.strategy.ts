import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

/** Pone en la pestaña del navegador el título de la ruta seguido del nombre del sistema: "Cursos · EduMatrícula". */
@Injectable()
export class TituloStrategy extends TitleStrategy {
  private readonly titulo = inject(Title);

  override updateTitle(estado: RouterStateSnapshot): void {
    const tituloRuta = this.buildTitle(estado);
    this.titulo.setTitle(tituloRuta ? `${tituloRuta} · EduMatrícula` : 'EduMatrícula');
  }
}
