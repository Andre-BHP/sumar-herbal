import { ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, computed, inject, input, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Api, mensajeError } from '../nucleo/api';
import { Seo } from '../nucleo/seo';
import { Pedido, WHATSAPP } from '../nucleo/modelos';
import { EstadoPedidoPipe, FechaPipe, PesosPipe, enlaceWhatsApp } from '../nucleo/formato';
import { pedidoRecordado, recordarPedido } from '../nucleo/scripts';

const PASOS = ['pendiente', 'pagada', 'enviada', 'entregada'] as const;

/** Confirmación y seguimiento. Sirve para /pedido/:folio y para /rastrear. */
@Component({
  selector: 'app-pedido',
  imports: [FormsModule, RouterLink, PesosPipe, EstadoPedidoPipe, FechaPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="contenedor caja">
      @if (pedido(); as p) {
        <p class="antetitulo">Pedido <span class="mono">{{ p.folio }}</span></p>
        <h1>
          @switch (p.estado) {
            @case ('pendiente') { Esperando la <em>confirmación</em> del pago }
            @case ('pagada') { Gracias, {{ primerNombre() }}. Tu pago <em>llegó</em> }
            @case ('enviada') { Tu pedido va en <em>camino</em> }
            @case ('entregada') { Pedido <em>entregado</em> }
            @default { Pedido <em>cancelado</em> }
          }
        </h1>
        @if (p.estado === 'pendiente') {
          <p class="sub" role="status">Si ya pagaste, en unos segundos verás la confirmación aquí. Guarda tu folio para rastrear tu pedido.</p>
        } @else if (p.estado === 'pagada') {
          <p class="sub">Te mandamos la confirmación por correo. Te avisaremos cuando salga a paquetería.</p>
        }

        @if (p.estado !== 'cancelada') {
          <ol class="linea" aria-label="Estado del pedido">
            @for (e of pasos; track e; let i = $index) {
              <li [class.hecho]="indice() >= i" [attr.aria-current]="indice() === i ? 'step' : null">
                <span class="punto" aria-hidden="true"></span>{{ e | estadoPedido }}
              </li>
            }
          </ol>
        }
        @if (p.guia) {
          <p class="guia">Paquetería <strong>{{ p.paqueteria }}</strong>, guía <span class="mono">{{ p.guia }}</span></p>
        }

        <section class="detalle" aria-label="Productos">
          <ul>
            @for (i of p.items; track i.producto_id) {
              <li><span>{{ i.cantidad }} × {{ i.nombre_producto }}</span><span class="precio">{{ i.subtotal_centavos | pesos }}</span></li>
            }
          </ul>
          <dl>
            <div><dt>Envío a {{ p.envio_ciudad }}, {{ p.envio_estado }}</dt><dd class="precio">{{ p.envio_centavos ? (p.envio_centavos | pesos) : 'Gratis' }}</dd></div>
            <div class="total"><dt>Total</dt><dd class="precio">{{ p.total_centavos | pesos }}</dd></div>
          </dl>
          <p class="fecha">Creado el {{ p.creado_en | fecha }}@if (p.pagado_en) {, pagado el {{ p.pagado_en | fecha }}}</p>
        </section>
        <div class="acciones">
          <a routerLink="/catalogo" class="boton boton-primario">Seguir comprando</a>
          <a [href]="whats()" target="_blank" rel="noopener" class="boton boton-secundario">Ayuda por WhatsApp</a>
        </div>
      } @else {
        <p class="antetitulo">Rastrear pedido</p>
        <h1>¿Dónde está mi <em>pedido</em>?</h1>
        <p class="sub">Escribe el folio que te llegó por correo y el correo con el que compraste.</p>
        <form class="form" (ngSubmit)="buscar()" #f="ngForm">
          <div class="campo"><label for="folio">Folio</label>
            <input id="folio" name="folio" [(ngModel)]="folioForm" required placeholder="SH-XXXXXXXXXX" autocomplete="off" />
          </div>
          <div class="campo"><label for="correo">Correo</label>
            <input id="correo" name="correo" type="email" [(ngModel)]="correoForm" required autocomplete="email" />
          </div>
          @if (error()) { <p class="aviso-error" role="alert">{{ error() }}</p> }
          <button class="boton boton-primario" type="submit" [disabled]="buscando()">{{ buscando() ? 'Buscando...' : 'Buscar pedido' }}</button>
        </form>
      }
    </div>
  `,
  styles: `
    .caja { display: grid; gap: var(--s-5); padding-block: var(--s-12); max-width: 760px; }
    h1 { font-size: var(--t-2xl); }
    .sub { color: var(--muted); font-size: var(--t-lg); }
    .mono { font-family: var(--f-mono); }
    .linea { list-style: none; margin: var(--s-4) 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--s-2); font-size: var(--t-xs); }
    .linea li { display: grid; gap: var(--s-2); color: var(--muted); padding-top: var(--s-3); border-top: 3px solid var(--linea); }
    .linea li.hecho { color: var(--dark); border-top-color: var(--lav); font-weight: 600; }
    .punto { display: none; }
    .guia { padding: var(--s-4); border-radius: var(--r-md); background: var(--lav-light); }
    .detalle { padding: var(--s-6); border-radius: var(--r-lg); background: var(--white); border: 1px solid var(--linea); display: grid; gap: var(--s-4); }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--s-2); }
    li, dl div { display: flex; justify-content: space-between; gap: var(--s-4); }
    .linea li { display: grid; }
    dl { margin: 0; display: grid; gap: var(--s-2); padding-top: var(--s-4); border-top: 1px solid var(--linea); }
    dd { margin: 0; }
    .total { font-weight: 700; font-size: var(--t-lg); }
    .fecha { font-size: var(--t-xs); color: var(--muted); }
    .acciones { display: flex; flex-wrap: wrap; gap: var(--s-3); }
    .form { display: grid; gap: var(--s-4); max-width: 440px; }
  `,
})
export class PedidoPagina {
  readonly folio = input<string>();
  private api = inject(Api);
  private router = inject(Router);
  private navegador = isPlatformBrowser(inject(PLATFORM_ID));
  readonly pasos = PASOS;
  readonly pedido = signal<Pedido | null>(null);
  readonly error = signal<string | null>(null);
  readonly buscando = signal(false);
  folioForm = '';
  correoForm = '';
  private correo: string | null = null;
  private intentos = 0;

  readonly indice = computed(() => PASOS.indexOf((this.pedido()?.estado ?? 'pendiente') as (typeof PASOS)[number]));
  readonly primerNombre = computed(() => this.pedido()?.cliente_nombre.split(' ')[0] ?? '');
  readonly whats = computed(() => enlaceWhatsApp(WHATSAPP, `Hola, pregunto por mi pedido ${this.pedido()?.folio ?? ''}.`));

  constructor() {
    inject(Seo).poner({ titulo: 'Tu pedido', descripcion: 'Estado de tu pedido en Sumar Herbal.', ruta: '/rastrear', indexar: false });
    if (!this.navegador) return;
    const temporizador = setInterval(() => this.consultar(), 4000);
    inject(DestroyRef).onDestroy(() => clearInterval(temporizador));
    queueMicrotask(() => {
      const f = this.folio();
      if (!f) return;
      this.folioForm = f;
      this.correo = pedidoRecordado(f);
      this.consultar();
    });
  }

  /** Mientras el pago está pendiente, revisa cada 4 s (máximo 2 minutos) por si llega el webhook. */
  private async consultar(): Promise<void> {
    const f = this.folio() ?? this.pedido()?.folio;
    if (!f || !this.correo) return;
    const actual = this.pedido();
    if (actual && actual.estado !== 'pendiente') return;
    if (actual && ++this.intentos > 30) return;
    try {
      this.pedido.set(await firstValueFrom(this.api.rastrear(f, this.correo)));
    } catch {
      /* se muestra el formulario */
    }
  }

  async buscar(): Promise<void> {
    if (!this.folioForm || !this.correoForm) return;
    this.buscando.set(true);
    this.error.set(null);
    try {
      const folio = this.folioForm.trim().toUpperCase();
      const p = await firstValueFrom(this.api.rastrear(folio, this.correoForm));
      this.correo = this.correoForm.trim().toLowerCase();
      recordarPedido(p.folio, this.correo);
      this.pedido.set(p);
      this.router.navigate(['/pedido', p.folio], { replaceUrl: true });
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.buscando.set(false);
    }
  }
}
