import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, combineLatest, map, of, switchMap } from 'rxjs';
import { Api } from '../nucleo/api';
import { Seo, SITIO } from '../nucleo/seo';
import { LEYENDA, Producto, WHATSAPP, datosLinea } from '../nucleo/modelos';
import { PesosPipe, enlaceWhatsApp } from '../nucleo/formato';
import { Carrito } from '../nucleo/carrito';
import { volarABolsa } from '../nucleo/vuelo';
import { FotoProducto } from '../componentes/foto-producto';
import { TarjetaProducto } from '../componentes/tarjeta-producto';
import { Lamina } from '../componentes/lamina';

@Component({
  selector: 'app-producto',
  imports: [RouterLink, FotoProducto, TarjetaProducto, Lamina, PesosPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (estado() === 'cargando') {
      <div class="contenedor ficha"><div class="esqueleto" style="aspect-ratio: 4/5"></div><div class="esqueleto" style="height: 320px"></div></div>
    } @else if (p(); as p) {
      <nav class="contenedor migas" aria-label="Ruta">
        <a routerLink="/catalogo">Catálogo</a> <span aria-hidden="true">/</span>
        <a routerLink="/catalogo" [queryParams]="{ linea: p.linea }">{{ p.linea }}</a> <span aria-hidden="true">/</span>
        <span aria-current="page">{{ p.nombre }}</span>
      </nav>
      <article class="contenedor ficha" [style.--fondo]="linea().fondo" [style.--punto]="linea().color">
        <div class="escena">
          <app-lamina [tipo]="lamina()" class="lamina" />
          <app-foto-producto #foto [imagen]="p.imagen" [alt]="p.nombre + (p.presentacion ? ', ' + p.presentacion : '')" [prioridad]="true" sizes="(min-width: 900px) 520px, 92vw" [style.view-transition-name]="'foto-' + p.slug" />
          @for (e of etiquetas(); track e; let i = $index) {
            <span class="flota" [class]="'flota f' + i" [style.animation-delay]="300 + i * 120 + 'ms'">{{ e }}</span>
          }
        </div>
        <div class="info">
          <span class="chip">{{ p.linea }}</span>
          <h1>{{ p.nombre }}</h1>
          <p class="precio grande">{{ p.precio_centavos | pesos }}</p>
          @if (p.descripcion) { <p class="desc">{{ p.descripcion }}</p> }

          <div class="compra">
            @if (!p.venta_en_linea) {
              <a class="boton boton-primario" [href]="whats()" target="_blank" rel="noopener">Pedir por WhatsApp</a>
              <p class="nota">Este producto se vende por WhatsApp.</p>
            } @else if (p.disponible) {
              <div class="cantidad" role="group" aria-label="Cantidad">
                <button type="button" (click)="cantidad.set(cantidad() - 1)" [disabled]="cantidad() <= 1" aria-label="Uno menos">−</button>
                <span aria-live="polite">{{ cantidad() }}</span>
                <button type="button" (click)="cantidad.set(cantidad() + 1)" [disabled]="cantidad() >= maxCantidad()" aria-label="Uno más">+</button>
              </div>
              <button type="button" class="boton boton-primario" (click)="agregar()">Agregar a la bolsa</button>
              <p class="existencia"><span class="punto-verde" aria-hidden="true"></span>En existencia{{ p.stock <= 5 ? ': quedan ' + p.stock : '' }}</p>
            } @else {
              <p class="agotado">Agotado por ahora.</p>
              <a class="boton boton-secundario" [href]="whats()" target="_blank" rel="noopener">Avísenme por WhatsApp</a>
            }
          </div>
          @if (p.venta_en_linea && p.disponible) {
            <a class="whats" [href]="whats()" target="_blank" rel="noopener">Pregunta por WhatsApp</a>
          }

          <dl class="detalles">
            @if (p.presentacion) { <div><dt>Presentación</dt><dd>{{ p.presentacion }}</dd></div> }
            @if (p.modo_uso) { <div><dt>Modo de uso</dt><dd>{{ p.modo_uso }}</dd></div> }
            @if (p.ingredientes) { <div><dt>Ingredientes</dt><dd>{{ p.ingredientes }}</dd></div> }
            @if (p.objetivo) { <div><dt>Objetivo de bienestar</dt><dd>{{ p.objetivo }}</dd></div> }
          </dl>
          <p class="leyenda">{{ leyenda }} Consulta a tu médico si estás embarazada, en lactancia o tomas medicamentos.</p>
        </div>
      </article>

      @if (relacionados().length) {
        <section class="contenedor relacionados" aria-labelledby="t-rel">
          <h2 id="t-rel">Combina bien <em>con</em></h2>
          <div class="rejilla">
            @for (r of relacionados(); track r.id) { <app-tarjeta-producto [producto]="r" /> }
          </div>
        </section>
      }
    } @else {
      <div class="contenedor no-hay">
        <h1>No encontramos este <em>producto</em></h1>
        <p>Puede que ya no esté a la venta.</p>
        <a routerLink="/catalogo" class="boton boton-primario">Ver catálogo</a>
      </div>
    }
  `,
  styles: `
    .migas { padding-top: var(--s-6); font-size: var(--t-sm); color: var(--muted); display: flex; flex-wrap: wrap; gap: var(--s-2); }
    .migas a { color: var(--muted); }
    .ficha { display: grid; gap: var(--s-8); grid-template-columns: 1fr; padding-top: var(--s-6); }
    @media (min-width: 900px) { .ficha { grid-template-columns: 1.05fr 1fr; gap: var(--s-16); align-items: start; } .escena { position: sticky; top: 88px; } }
    .escena { position: relative; background: var(--fondo); border-radius: var(--r-lg); padding: var(--s-8) var(--s-6) var(--s-4); overflow: hidden; }
    .lamina { position: absolute; inset: 4% 8% 18% 8%; opacity: 0.45; }
    .lamina ::ng-deep .trazo { stroke-dasharray: 900; stroke-dashoffset: 900; animation: dibuja 1.6s var(--ease-salida) forwards; }
    @keyframes dibuja { to { stroke-dashoffset: 0; } }
    app-foto-producto { position: relative; max-width: 460px; margin-inline: auto; }
    .flota { position: absolute; padding: var(--s-1) var(--s-3); border-radius: var(--r-pill); background: rgb(255 255 255 / 0.9); box-shadow: var(--sombra-1); font-size: var(--t-xs); font-weight: 600; animation: aparece var(--d-lenta) var(--ease-salida) both, vaiven 6s ease-in-out infinite alternate; }
    .f0 { top: 16%; left: 6%; } .f1 { top: 42%; right: 6%; } .f2 { bottom: 16%; left: 10%; }
    @keyframes aparece { from { opacity: 0; transform: translateY(8px) scale(0.96); } }
    @keyframes vaiven { to { translate: 0 -6px; } }
    .info { display: grid; gap: var(--s-4); align-content: start; }
    h1 { font-size: var(--t-2xl); }
    .grande { font-size: var(--t-xl); }
    .desc { font-size: var(--t-lg); color: var(--muted); max-width: 52ch; }
    .compra { display: flex; flex-wrap: wrap; gap: var(--s-3); align-items: center; padding: var(--s-4) 0; border-block: 1px solid var(--linea); }
    .cantidad { display: inline-flex; align-items: center; border: 1.5px solid var(--linea-fuerte); border-radius: var(--r-pill); }
    .cantidad button { width: 44px; height: 44px; border: 0; background: none; cursor: pointer; font-size: 1.2rem; border-radius: 50%; }
    .cantidad button:disabled { opacity: 0.35; cursor: not-allowed; }
    .cantidad span { min-width: 28px; text-align: center; font-family: var(--f-mono); }
    .existencia { width: 100%; display: flex; align-items: center; gap: var(--s-2); font-size: var(--t-sm); }
    .punto-verde { width: 8px; height: 8px; border-radius: 50%; background: var(--green); }
    .agotado, .nota { width: 100%; color: var(--muted); font-size: var(--t-sm); }
    .whats { font-size: var(--t-sm); font-weight: 600; width: fit-content; }
    .detalles { display: grid; gap: var(--s-4); margin: var(--s-2) 0 0; }
    .detalles dt { font-family: var(--f-mono); font-size: var(--t-xs); letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
    .detalles dd { margin: var(--s-1) 0 0; }
    .relacionados { padding-top: var(--s-seccion); }
    .relacionados h2 { font-size: var(--t-2xl); margin-bottom: var(--s-8); }
    .rejilla { display: grid; gap: var(--s-4); grid-template-columns: repeat(2, minmax(0, 1fr)); }
    @media (min-width: 900px) { .rejilla { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--s-6); } }
    .no-hay { display: grid; gap: var(--s-4); justify-items: start; padding: var(--s-16) var(--canal); }
  `,
})
export class ProductoPagina {
  readonly slug = input.required<string>();
  private api = inject(Api);
  private seo = inject(Seo);
  private carrito = inject(Carrito);
  private foto = viewChild('foto', { read: ElementRef });
  readonly leyenda = LEYENDA;
  readonly cantidad = signal(1);

  private datos = toSignal(
    toObservable(this.slug).pipe(
      switchMap((slug) =>
        combineLatest([this.api.producto(slug).pipe(catchError(() => of(null))), this.api.productos().pipe(catchError(() => of([] as Producto[])))]).pipe(
          map(([p, todos]) => ({ p, todos })),
        ),
      ),
    ),
  );

  readonly estado = computed(() => (this.datos() === undefined ? 'cargando' : 'listo'));
  readonly p = computed(() => this.datos()?.p ?? null);
  readonly linea = computed(() => datosLinea(this.p()?.linea ?? 'Tinturas'));
  readonly lamina = computed<'espiga' | 'rama' | 'flor'>(() => {
    const l = this.p()?.linea;
    return l === 'Aromaterapia' ? 'espiga' : l === 'Microdosis' ? 'rama' : 'flor';
  });
  readonly etiquetas = computed(() => {
    const p = this.p();
    if (!p) return [];
    return [p.objetivo, p.presentacion, p.linea === 'Microdosis' ? 'Fórmula herbal' : p.linea].filter(Boolean).slice(0, 3);
  });
  readonly maxCantidad = computed(() => Math.min(20, this.p()?.stock ?? 1));
  readonly whats = computed(() => enlaceWhatsApp(WHATSAPP, `Hola, tengo una pregunta sobre ${this.p()?.nombre ?? 'un producto'}.`));
  readonly relacionados = computed(() => {
    const p = this.p();
    const todos = this.datos()?.todos ?? [];
    if (!p) return [];
    const mismos = todos.filter((o) => o.id !== p.id && o.disponible && (o.objetivo === p.objetivo || o.linea === p.linea));
    const otros = todos.filter((o) => o.id !== p.id && o.disponible && !mismos.includes(o));
    return [...mismos, ...otros].slice(0, 4);
  });

  constructor() {
    effect(() => {
      const p = this.p();
      if (p) this.ponerSeo(p);
    });
  }

  agregar(): void {
    const p = this.p();
    if (!p) return;
    this.carrito.agregar(p, this.cantidad());
    volarABolsa(this.foto()?.nativeElement);
    this.cantidad.set(1);
  }

  private ponerSeo(p: Producto): void {
    const ruta = `/producto/${p.slug}`;
    const imagen = p.imagen ? `${p.imagen}-1080.webp` : undefined;
    this.seo.poner({
      titulo: p.nombre,
      descripcion: `${p.descripcion || p.nombre} Compra en línea en Sumar Herbal, Zapopan. Envío a todo México.`.slice(0, 160),
      ruta,
      imagen,
      jsonld: {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.nombre,
        description: p.descripcion,
        image: imagen ? (imagen.startsWith('http') ? imagen : SITIO + imagen) : undefined,
        sku: p.slug,
        category: p.linea,
        brand: { '@type': 'Brand', name: 'Sumar Herbal' },
        offers: {
          '@type': 'Offer',
          url: SITIO + ruta,
          priceCurrency: 'MXN',
          price: (p.precio_centavos / 100).toFixed(2),
          availability: p.disponible ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@id': `${SITIO}/#negocio` },
        },
      },
    });
  }
}
