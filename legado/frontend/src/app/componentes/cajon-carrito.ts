import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Carrito } from '../nucleo/carrito';
import { PesosPipe } from '../nucleo/formato';
import { FotoProducto } from './foto-producto';

/** Cajón lateral, cerrado por defecto. Usa <dialog> para atrapar el foco y cerrar con Esc. */
@Component({
  selector: 'app-cajon-carrito',
  imports: [PesosPipe, FotoProducto, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg class="cajon" aria-labelledby="titulo-bolsa" (close)="carrito.abierto.set(false)" (click)="clicFondo($event)">
      <div class="interior">
        <div class="cabeza">
          <h2 id="titulo-bolsa">Tu <em>bolsa</em></h2>
          <button type="button" class="cerrar" (click)="cerrar()" aria-label="Cerrar bolsa">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        @if (carrito.lineas().length) {
          <ul class="lineas">
            @for (l of carrito.lineas(); track l.producto_id) {
              <li>
                <a class="mini" [routerLink]="['/producto', l.slug]" (click)="cerrar()" tabindex="-1">
                  <app-foto-producto [imagen]="l.imagen" [alt]="l.nombre" sizes="72px" />
                </a>
                <div class="datos">
                  <a [routerLink]="['/producto', l.slug]" (click)="cerrar()" class="nombre">{{ l.nombre }}</a>
                  <span class="precio">{{ l.precio_centavos * l.cantidad | pesos }}</span>
                  <div class="cantidad" role="group" [attr.aria-label]="'Cantidad de ' + l.nombre">
                    <button type="button" (click)="carrito.cambiar(l.producto_id, l.cantidad - 1)" [attr.aria-label]="l.cantidad === 1 ? 'Quitar ' + l.nombre : 'Quitar uno'">−</button>
                    <span aria-live="polite">{{ l.cantidad }}</span>
                    <button type="button" (click)="carrito.cambiar(l.producto_id, l.cantidad + 1)" [disabled]="l.cantidad >= l.stock" aria-label="Agregar uno">+</button>
                  </div>
                </div>
                <button type="button" class="boton-texto quitar" (click)="carrito.quitar(l.producto_id)">Quitar</button>
              </li>
            }
          </ul>
          <div class="resumen">
            <div class="total"><span>Subtotal</span><span class="precio">{{ carrito.subtotal() | pesos }}</span></div>
            <p class="nota">El envío y el total final se calculan en el siguiente paso.</p>
            <button type="button" class="boton boton-primario ancho" (click)="irAPagar()">Continuar al pago</button>
            <button type="button" class="boton-texto" (click)="cerrar()">Seguir comprando</button>
          </div>
        } @else {
          <div class="vacia">
            <p>Tu bolsa está vacía.</p>
            <a routerLink="/catalogo" class="boton boton-primario" (click)="cerrar()">Ver catálogo</a>
          </div>
        }
      </div>
    </dialog>
  `,
  styles: `
    .cajon { margin: 0 0 0 auto; height: 100dvh; max-height: 100dvh; width: min(440px, 100vw); max-width: 100vw; padding: 0; border: 0; border-radius: var(--r-lg) 0 0 var(--r-lg); background: var(--cream); color: var(--dark); box-shadow: var(--sombra-2); }
    .cajon[open] { animation: entra var(--d-media) var(--ease-salida); }
    .cajon::backdrop { background: rgb(26 20 40 / 0.4); backdrop-filter: blur(2px); }
    @keyframes entra { from { transform: translateX(100%); } }
    .interior { display: flex; flex-direction: column; height: 100%; padding: var(--s-6); }
    .cabeza { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--s-4); }
    h2 { font-size: var(--t-xl); }
    .cerrar { width: 44px; height: 44px; border-radius: 50%; border: 0; background: transparent; cursor: pointer; display: grid; place-items: center; }
    .cerrar:hover { background: var(--lav-light); }
    .lineas { list-style: none; margin: 0; padding: 0; overflow-y: auto; flex: 1; }
    li { display: grid; grid-template-columns: 72px 1fr auto; gap: var(--s-3); padding: var(--s-3) 0; border-bottom: 1px solid var(--linea); align-items: start; }
    .mini { display: block; width: 72px; border-radius: var(--r-sm); background: var(--lav-pale); }
    .datos { display: grid; gap: var(--s-1); }
    .nombre { color: var(--dark); text-decoration: none; font-weight: 600; font-size: var(--t-sm); }
    .cantidad { display: inline-flex; align-items: center; border: 1px solid var(--linea-fuerte); border-radius: var(--r-pill); width: fit-content; }
    .cantidad button { width: 36px; height: 36px; border: 0; background: none; cursor: pointer; font-size: 1.1rem; border-radius: 50%; }
    .cantidad button:disabled { opacity: 0.35; cursor: not-allowed; }
    .cantidad span { min-width: 24px; text-align: center; font-family: var(--f-mono); font-size: var(--t-sm); }
    .quitar { font-size: var(--t-xs); }
    .resumen { padding-top: var(--s-4); display: grid; gap: var(--s-3); }
    .total { display: flex; justify-content: space-between; font-weight: 600; font-size: var(--t-lg); }
    .nota { font-size: var(--t-xs); color: var(--muted); }
    .ancho { width: 100%; }
    .vacia { flex: 1; display: grid; place-content: center; gap: var(--s-4); text-align: center; color: var(--muted); }
  `,
})
export class CajonCarrito {
  readonly carrito = inject(Carrito);
  private router = inject(Router);
  private dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    effect(() => {
      const d = this.dlg().nativeElement;
      if (this.carrito.abierto() && !d.open) d.showModal();
      if (!this.carrito.abierto() && d.open) d.close();
    });
  }

  cerrar(): void {
    this.carrito.abierto.set(false);
  }

  clicFondo(e: MouseEvent): void {
    if (e.target === this.dlg().nativeElement) this.cerrar();
  }

  irAPagar(): void {
    this.cerrar();
    this.router.navigate(['/checkout']);
  }
}
