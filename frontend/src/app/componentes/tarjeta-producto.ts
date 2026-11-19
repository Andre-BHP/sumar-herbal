import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FotoProducto } from './foto-producto';
import { Producto, WHATSAPP, datosLinea } from '../nucleo/modelos';
import { PesosPipe, enlaceWhatsApp } from '../nucleo/formato';
import { Carrito } from '../nucleo/carrito';
import { volarABolsa } from '../nucleo/vuelo';

@Component({
  selector: 'app-tarjeta-producto',
  imports: [RouterLink, FotoProducto, PesosPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = producto();
    <article class="tarjeta" [class.lista]="modo() === 'lista'" [style.--fondo]="linea().fondo" [style.--punto]="linea().color">
      <a class="foto" [routerLink]="['/producto', p.slug]" [attr.aria-label]="p.nombre" tabindex="-1">
        <app-foto-producto #foto [imagen]="p.imagen" [alt]="p.nombre + (p.presentacion ? ', ' + p.presentacion : '')" [prioridad]="prioridad()" [style.view-transition-name]="'foto-' + p.slug" />
      </a>
      <div class="cuerpo">
        <span class="chip">{{ p.linea }}</span>
        <h3><a [routerLink]="['/producto', p.slug]">{{ p.nombre }}</a></h3>
        @if (modo() === 'lista' && p.descripcion) {
          <p class="desc">{{ p.descripcion }}</p>
        }
        <div class="pie">
          <span class="precio">{{ p.precio_centavos | pesos }}</span>
          @if (!p.venta_en_linea) {
            <a class="boton boton-secundario chico" [href]="whats()" target="_blank" rel="noopener">Pedir por WhatsApp</a>
          } @else if (p.disponible) {
            <button type="button" class="boton boton-secundario chico" (click)="agregar()" [attr.aria-label]="'Agregar ' + p.nombre + ' a la bolsa'">
              Agregar
            </button>
          } @else {
            <span class="agotado">Agotado</span>
          }
        </div>
      </div>
    </article>
  `,
  styles: `
    :host { display: block; }
    .tarjeta { position: relative; height: 100%; display: flex; flex-direction: column; border-radius: var(--r-md); background: var(--fondo); transition: box-shadow var(--d-media) var(--ease-salida), transform var(--d-media) var(--ease-salida); }
    .tarjeta:hover { box-shadow: var(--sombra-2); transform: translateY(-2px); }
    .foto { display: block; padding: var(--s-4) var(--s-4) 0; }
    .foto app-foto-producto { transition: transform var(--d-lenta) var(--ease-salida); }
    .tarjeta:hover .foto app-foto-producto { transform: scale(1.03); }
    .cuerpo { display: flex; flex-direction: column; gap: var(--s-2); padding: var(--s-3) var(--s-4) var(--s-4); flex: 1; }
    h3 { font-family: var(--f-texto); font-size: var(--t-base); font-weight: 600; letter-spacing: -0.01em; line-height: 1.3; }
    h3 a { color: var(--dark); text-decoration: none; }
    h3 a::after { content: ''; position: absolute; inset: 0; border-radius: var(--r-md); }
    h3 a:focus-visible { outline: none; }
    h3 a:focus-visible::after { outline: 3px solid var(--lav); outline-offset: 2px; }
    .desc { color: var(--muted); font-size: var(--t-sm); }
    .pie { margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: var(--s-2); padding-top: var(--s-2); }
    .precio { font-size: var(--t-lg); }
    .chico { position: relative; z-index: 1; min-height: 44px; padding: 0 var(--s-4); background: var(--white); }
    .agotado { font-size: var(--t-xs); color: var(--muted); font-family: var(--f-mono); }
    .lista { flex-direction: row; align-items: center; }
    .lista .foto { width: 112px; flex: none; padding: var(--s-2); }
    .lista .cuerpo { padding: var(--s-3) var(--s-4) var(--s-3) 0; }
    @media (max-width: 420px) { .chico { padding: 0 var(--s-3); } .precio { font-size: var(--t-base); } }
  `,
})
export class TarjetaProducto {
  readonly producto = input.required<Producto>();
  readonly modo = input<'cuadricula' | 'lista'>('cuadricula');
  readonly prioridad = input(false);
  private carrito = inject(Carrito);
  private foto = viewChild('foto', { read: ElementRef });
  readonly linea = computed(() => datosLinea(this.producto().linea));
  readonly whats = computed(() => enlaceWhatsApp(WHATSAPP, `Hola, me interesa ${this.producto().nombre}.`));

  agregar(): void {
    this.carrito.agregar(this.producto());
    volarABolsa(this.foto()?.nativeElement);
  }
}
