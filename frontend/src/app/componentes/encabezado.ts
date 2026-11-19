import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Carrito } from '../nucleo/carrito';
import { SesionStore } from '../nucleo/sesion';

@Component({
  selector: 'app-encabezado',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barra">
      <div class="contenedor fila">
        <a routerLink="/" class="marca" aria-label="Sumar Herbal, inicio">
          <img src="/img/marca/logo-96.webp" alt="" width="40" height="40" />
          <span>Sumar <em>Herbal</em></span>
        </a>
        <nav class="nav" [class.abierta]="menu()" id="menu-principal" aria-label="Principal">
          <a routerLink="/catalogo" routerLinkActive="activo" (click)="menu.set(false)">Catálogo</a>
          <a routerLink="/nosotros" routerLinkActive="activo" (click)="menu.set(false)">Nosotros</a>
          <a routerLink="/rastrear" routerLinkActive="activo" (click)="menu.set(false)">Rastrear pedido</a>
          <a [routerLink]="sesion.esAdmin() ? '/admin' : '/cuenta'" routerLinkActive="activo" (click)="menu.set(false)">
            {{ sesion.esAdmin() ? 'Administración' : sesion.usuario() ? 'Mi cuenta' : 'Entrar' }}
          </a>
        </nav>
        <div class="acciones">
          <button type="button" class="bolsa" data-bolsa (click)="carrito.abierto.set(true)" [attr.aria-label]="'Abrir bolsa, ' + carrito.piezas() + ' productos'">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
            </svg>
            <span class="cuenta" [class.vacia]="!carrito.piezas()">{{ carrito.piezas() }}</span>
          </button>
          <button type="button" class="hamburguesa" (click)="menu.set(!menu())" [attr.aria-expanded]="menu()" aria-controls="menu-principal">
            <span class="solo-lectores">Menú</span>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              @if (menu()) { <path d="M6 6l12 12M18 6 6 18" /> } @else { <path d="M4 8h16M4 16h16" /> }
            </svg>
          </button>
        </div>
      </div>
    </header>
  `,
  styles: `
    .barra { position: sticky; top: 0; z-index: 40; background: rgb(250 247 255 / 0.88); backdrop-filter: saturate(1.4) blur(10px); border-bottom: 1px solid var(--linea); }
    .fila { display: flex; align-items: center; justify-content: space-between; gap: var(--s-4); min-height: 68px; }
    .marca { display: flex; align-items: center; gap: var(--s-2); color: var(--dark); text-decoration: none; font-family: var(--f-display); font-size: 1.35rem; font-variation-settings: 'opsz' 48; letter-spacing: -0.01em; }
    .marca em { font-style: italic; color: var(--lav-dark); }
    .nav { display: flex; gap: var(--s-6); }
    .nav a { color: var(--dark); text-decoration: none; font-size: var(--t-sm); font-weight: 500; padding: var(--s-2) 0; border-bottom: 1.5px solid transparent; }
    .nav a:hover, .nav a.activo { border-bottom-color: var(--lav); }
    .acciones { display: flex; align-items: center; gap: var(--s-2); }
    .bolsa, .hamburguesa { position: relative; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; border: 0; background: transparent; cursor: pointer; color: var(--dark); }
    .bolsa:hover, .hamburguesa:hover { background: var(--lav-light); }
    .cuenta { position: absolute; top: 2px; right: 0; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px; background: var(--lav); color: var(--white); font: 600 11px/20px var(--f-mono); text-align: center; transition: transform var(--d-rapida) var(--ease-salida); }
    .cuenta.vacia { transform: scale(0); }
    .hamburguesa { display: none; }
    @media (max-width: 800px) {
      .hamburguesa { display: grid; }
      .nav { position: absolute; top: 100%; left: 0; right: 0; flex-direction: column; gap: 0; padding: var(--s-2) var(--canal) var(--s-4); background: var(--cream); border-bottom: 1px solid var(--linea); box-shadow: var(--sombra-1); display: none; }
      .nav.abierta { display: flex; }
      .nav a { padding: var(--s-3) 0; font-size: var(--t-base); border-bottom: 1px solid var(--linea); }
      .marca span { font-size: 1.2rem; }
    }
  `,
})
export class Encabezado {
  readonly carrito = inject(Carrito);
  readonly sesion = inject(SesionStore);
  readonly menu = signal(false);
}
