import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Seo } from '../nucleo/seo';
import { Lamina } from '../componentes/lamina';

@Component({
  selector: 'app-no-encontrado',
  imports: [RouterLink, Lamina],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="contenedor caja">
      <app-lamina tipo="flor" class="flor" />
      <p class="antetitulo">Error 404</p>
      <h1>Esta página aún no <em>brota</em></h1>
      <p>La dirección no existe o cambió de lugar.</p>
      <a routerLink="/catalogo" class="boton boton-primario">Ir al catálogo</a>
    </section>
  `,
  styles: `
    .caja { display: grid; gap: var(--s-4); justify-items: start; padding-block: var(--s-16); }
    .flor { width: 120px; height: 120px; }
    h1 { font-size: var(--t-2xl); }
  `,
})
export class NoEncontrado {
  constructor() {
    inject(Seo).poner({ titulo: 'Página no encontrada', descripcion: 'La página no existe.', ruta: '/404', indexar: false });
  }
}
