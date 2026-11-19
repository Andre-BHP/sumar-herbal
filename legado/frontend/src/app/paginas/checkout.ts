import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, PLATFORM_ID, computed, effect, inject, signal, viewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Api, mensajeError } from '../nucleo/api';
import { Carrito } from '../nucleo/carrito';
import { SesionStore } from '../nucleo/sesion';
import { Seo } from '../nucleo/seo';
import { ConfigPagos, Cotizacion, Pedido, WHATSAPP } from '../nucleo/modelos';
import { PesosPipe, enlaceWhatsApp } from '../nucleo/formato';
import { cargarScript, recordarPedido } from '../nucleo/scripts';

const ESTADOS_MX = ['Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas', 'Chihuahua', 'Ciudad de México', 'Coahuila', 'Colima', 'Durango', 'Estado de México', 'Guanajuato', 'Guerrero', 'Hidalgo', 'Jalisco', 'Michoacán', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla', 'Querétaro', 'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas', 'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas'];

declare global {
  interface Window {
    paypal?: any;
    Stripe?: any;
  }
}

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink, PesosPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="contenedor">
      <header class="cabeza">
        <h1>Finalizar <em>compra</em></h1>
        <ol class="pasos" aria-label="Pasos">
          @for (n of ['Datos', 'Envío', 'Pago']; track n; let i = $index) {
            <li [class.activo]="paso() === i + 1" [class.hecho]="paso() > i + 1" [attr.aria-current]="paso() === i + 1 ? 'step' : null">
              <span class="num">{{ i + 1 }}</span>{{ n }}
            </li>
          }
        </ol>
      </header>

      @if (!carrito.lineas().length && !pedido()) {
        <div class="vacio">
          <p>Tu bolsa está vacía.</p>
          <a routerLink="/catalogo" class="boton boton-primario">Ver catálogo</a>
        </div>
      } @else {
        <div class="rejilla">
          <section class="principal" aria-live="polite">
            @if (error()) { <p class="aviso-error" role="alert">{{ error() }}</p> }

            @if (paso() === 1) {
              <form [formGroup]="datos" (ngSubmit)="siguiente(1)" novalidate class="form">
                <h2>Tus datos</h2>
                <p class="ayuda">Puedes comprar sin cuenta. Te mandamos la confirmación a tu correo.
                  @if (!sesion.usuario()) { <a routerLink="/cuenta" [queryParams]="{ volver: '/checkout' }">¿Ya tienes cuenta? Entra</a> }
                </p>
                <div class="campo"><label for="nombre">Nombre completo</label>
                  <input id="nombre" formControlName="nombre" autocomplete="name" [attr.aria-invalid]="invalido(datos, 'nombre')" aria-describedby="e-nombre" />
                  @if (invalido(datos, 'nombre')) { <span class="error" id="e-nombre">Escribe tu nombre.</span> }
                </div>
                <div class="campo"><label for="email">Correo</label>
                  <input id="email" type="email" formControlName="email" autocomplete="email" inputmode="email" [attr.aria-invalid]="invalido(datos, 'email')" aria-describedby="e-email" />
                  @if (invalido(datos, 'email')) { <span class="error" id="e-email">Escribe un correo válido.</span> }
                </div>
                <div class="campo"><label for="telefono">Teléfono (10 dígitos)</label>
                  <input id="telefono" type="tel" formControlName="telefono" autocomplete="tel-national" inputmode="tel" [attr.aria-invalid]="invalido(datos, 'telefono')" aria-describedby="e-tel" />
                  @if (invalido(datos, 'telefono')) { <span class="error" id="e-tel">Escribe 10 dígitos.</span> }
                </div>
                <button class="boton boton-primario" type="submit">Continuar al envío</button>
              </form>
            }

            @if (paso() === 2) {
              <form [formGroup]="envio" (ngSubmit)="siguiente(2)" novalidate class="form">
                <h2>Dirección de envío</h2>
                <div class="campo"><label for="calle">Calle y número</label>
                  <input id="calle" formControlName="calle" autocomplete="address-line1" [attr.aria-invalid]="invalido(envio, 'calle')" />
                  @if (invalido(envio, 'calle')) { <span class="error">Escribe la calle y el número.</span> }
                </div>
                <div class="doble">
                  <div class="campo"><label for="colonia">Colonia</label>
                    <input id="colonia" formControlName="colonia" autocomplete="address-level3" [attr.aria-invalid]="invalido(envio, 'colonia')" />
                    @if (invalido(envio, 'colonia')) { <span class="error">Escribe la colonia.</span> }
                  </div>
                  <div class="campo"><label for="cp">Código postal</label>
                    <input id="cp" formControlName="cp" autocomplete="postal-code" inputmode="numeric" maxlength="5" [attr.aria-invalid]="invalido(envio, 'cp')" />
                    @if (invalido(envio, 'cp')) { <span class="error">5 dígitos.</span> }
                  </div>
                </div>
                <div class="doble">
                  <div class="campo"><label for="ciudad">Ciudad o municipio</label>
                    <input id="ciudad" formControlName="ciudad" autocomplete="address-level2" [attr.aria-invalid]="invalido(envio, 'ciudad')" />
                    @if (invalido(envio, 'ciudad')) { <span class="error">Escribe la ciudad.</span> }
                  </div>
                  <div class="campo"><label for="estado">Estado</label>
                    <select id="estado" formControlName="estado" autocomplete="address-level1">
                      @for (e of estados; track e) { <option [value]="e">{{ e }}</option> }
                    </select>
                  </div>
                </div>
                <div class="campo"><label for="referencias">Referencias (opcional)</label>
                  <textarea id="referencias" formControlName="referencias" maxlength="300" placeholder="Entre calles, color de la casa..."></textarea>
                </div>
                <div class="acciones">
                  <button class="boton-texto" type="button" (click)="paso.set(1)">Volver</button>
                  <button class="boton boton-primario" type="submit" [disabled]="trabajando()">{{ trabajando() ? 'Apartando tus productos...' : 'Continuar al pago' }}</button>
                </div>
              </form>
            }

            @if (paso() === 3 && pedido(); as p) {
              <div class="form">
                <h2>Pago</h2>
                <p class="ayuda">Pedido <span class="mono">{{ p.folio }}</span>. Apartamos tus productos por {{ minutosRestantes() }} minutos.</p>
                @if (pagando()) { <p class="procesando" role="status">Confirmando tu pago...</p> }
                @if (config(); as c) {
                  @if (c.stripe_llave_publicable) {
                    <div class="metodo">
                      <h3>Google Pay o tarjeta</h3>
                      <div #express class="express"></div>
                      <div #tarjeta class="tarjeta"></div>
                      @if (stripeListo()) {
                        <button type="button" class="boton boton-secundario" (click)="pagarTarjeta()" [disabled]="pagando()">Pagar {{ p.total_centavos | pesos }} con tarjeta</button>
                      }
                    </div>
                  }
                  @if (c.paypal_client_id === 'simulado') {
                    <div class="metodo">
                      <h3>PayPal (modo de prueba local)</h3>
                      <p class="ayuda">Pago simulado para probar el recorrido sin credenciales. No existe en producción.</p>
                      <button type="button" class="boton boton-secundario" data-prueba="pagar-simulado" (click)="pagarSimulado(p)" [disabled]="pagando()">Pagar {{ p.total_centavos | pesos }} (simulado)</button>
                    </div>
                  } @else if (c.paypal_client_id) {
                    <div class="metodo">
                      <h3>PayPal</h3>
                      <div #paypal class="paypal"></div>
                    </div>
                  }
                  @if (!c.paypal_client_id && !c.stripe_llave_publicable) {
                    <p class="aviso-error">Los pagos en línea aún no están activados. Escríbenos por WhatsApp con tu folio y te ayudamos a pagar.</p>
                    <a class="boton boton-secundario" [href]="whatsPedido()" target="_blank" rel="noopener">Pagar por WhatsApp</a>
                  }
                } @else {
                  <div class="esqueleto" style="height: 120px"></div>
                }
                <p class="seguro">El total lo calcula nuestro servidor. Nunca vemos ni guardamos los datos de tu tarjeta.</p>
              </div>
            }
          </section>

          <aside class="resumen" aria-label="Resumen del pedido">
            <h2>Resumen</h2>
            <ul>
              @for (l of carrito.lineas(); track l.producto_id) {
                <li><span>{{ l.cantidad }} × {{ l.nombre }}</span><span class="precio">{{ l.precio_centavos * l.cantidad | pesos }}</span></li>
              }
            </ul>
            @if (cotizacion(); as c) {
              <dl>
                <div><dt>Subtotal</dt><dd class="precio">{{ c.subtotal_centavos | pesos }}</dd></div>
                <div><dt>Envío</dt><dd class="precio">{{ c.envio_centavos ? (c.envio_centavos | pesos) : 'Gratis' }}</dd></div>
                <div class="total"><dt>Total</dt><dd class="precio">{{ c.total_centavos | pesos }}</dd></div>
              </dl>
              @if (faltaParaGratis(); as f) { <p class="nota">Te faltan {{ f | pesos }} para el envío gratis.</p> }
            } @else {
              <div class="esqueleto" style="height: 96px"></div>
            }
            <a class="ayuda-whats" [href]="whatsAyuda" target="_blank" rel="noopener">¿Dudas? Escríbenos por WhatsApp</a>
          </aside>
        </div>
      }
    </div>
  `,
  styles: `
    .cabeza { padding: var(--s-10) 0 var(--s-6); display: grid; gap: var(--s-6); }
    h1 { font-size: var(--t-2xl); }
    .pasos { list-style: none; margin: 0; padding: 0; display: flex; gap: var(--s-4); flex-wrap: wrap; }
    .pasos li { display: flex; align-items: center; gap: var(--s-2); color: var(--muted); font-size: var(--t-sm); font-weight: 500; }
    .pasos .num { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; border: 1.5px solid var(--linea-fuerte); font-family: var(--f-mono); font-size: var(--t-xs); }
    .pasos .activo { color: var(--dark); }
    .pasos .activo .num { background: var(--dark); color: var(--white); border-color: var(--dark); }
    .pasos .hecho .num { background: var(--lav-light); border-color: var(--lav); }
    .rejilla { display: grid; gap: var(--s-8); grid-template-columns: 1fr; }
    @media (min-width: 960px) { .rejilla { grid-template-columns: 1.4fr 1fr; gap: var(--s-16); } .resumen { position: sticky; top: 88px; align-self: start; } }
    .form { display: grid; gap: var(--s-5); max-width: 560px; }
    h2 { font-size: var(--t-xl); }
    h3 { font-family: var(--f-texto); font-size: var(--t-base); font-weight: 600; margin-bottom: var(--s-3); }
    .ayuda { color: var(--muted); font-size: var(--t-sm); }
    .doble { display: grid; gap: var(--s-4); grid-template-columns: 1fr; }
    @media (min-width: 560px) { .doble { grid-template-columns: 1fr 1fr; } }
    .acciones { display: flex; gap: var(--s-6); align-items: center; justify-content: space-between; }
    .metodo { padding: var(--s-5); border: 1px solid var(--linea); border-radius: var(--r-md); background: var(--white); display: grid; gap: var(--s-3); }
    .paypal { min-height: 48px; }
    .tarjeta:empty, .express:empty { display: none; }
    .procesando { font-weight: 600; color: var(--lav-dark); }
    .seguro { font-size: var(--t-xs); color: var(--muted); }
    .mono { font-family: var(--f-mono); }
    .resumen { padding: var(--s-6); border-radius: var(--r-lg); background: var(--lav-light); display: grid; gap: var(--s-4); }
    .resumen ul { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--s-2); font-size: var(--t-sm); }
    .resumen li, dl div { display: flex; justify-content: space-between; gap: var(--s-4); }
    dl { margin: 0; display: grid; gap: var(--s-2); padding-top: var(--s-4); border-top: 1px solid var(--linea-fuerte); }
    dd { margin: 0; }
    .total { font-weight: 700; font-size: var(--t-lg); padding-top: var(--s-2); }
    .nota { font-size: var(--t-xs); color: var(--muted); }
    .ayuda-whats { font-size: var(--t-sm); font-weight: 600; }
    .vacio { display: grid; gap: var(--s-4); justify-items: start; padding: var(--s-12) 0; }
  `,
})
export class Checkout {
  readonly carrito = inject(Carrito);
  readonly sesion = inject(SesionStore);
  private api = inject(Api);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private navegador = isPlatformBrowser(inject(PLATFORM_ID));
  readonly estados = ESTADOS_MX;
  readonly whatsAyuda = enlaceWhatsApp(WHATSAPP, 'Hola, tengo una duda con mi compra en línea.');

  readonly paso = signal(1);
  readonly error = signal<string | null>(null);
  readonly trabajando = signal(false);
  readonly pagando = signal(false);
  readonly cotizacion = signal<Cotizacion | null>(null);
  readonly pedido = signal<Pedido | null>(null);
  readonly config = signal<ConfigPagos | null>(null);
  readonly stripeListo = signal(false);
  readonly ahora = signal(Date.now());
  private gratisDesde = signal<number | null>(null);

  private paypalDiv = viewChild<ElementRef<HTMLElement>>('paypal');
  private expressDiv = viewChild<ElementRef<HTMLElement>>('express');
  private tarjetaDiv = viewChild<ElementRef<HTMLElement>>('tarjeta');
  private stripe: any = null;
  private elementos: any = null;

  readonly datos = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    telefono: ['', [Validators.required, Validators.pattern(/^\D*(\d\D*){10,13}$/)]],
  });
  readonly envio = this.fb.nonNullable.group({
    calle: ['', [Validators.required, Validators.minLength(3)]],
    colonia: ['', Validators.required],
    cp: ['', [Validators.required, Validators.pattern(/^\d{5}$/)]],
    ciudad: ['Zapopan', Validators.required],
    estado: ['Jalisco', Validators.required],
    referencias: [''],
  });

  readonly minutosRestantes = computed(() => {
    const h = this.pedido()?.apartado_hasta;
    if (!h) return 15;
    const fin = new Date(h.endsWith('Z') ? h : h + 'Z').getTime();
    return Math.min(15, Math.max(0, Math.ceil((fin - this.ahora()) / 60000)));
  });
  readonly faltaParaGratis = computed(() => {
    const g = this.gratisDesde();
    const c = this.cotizacion();
    if (g == null || !c || c.envio_centavos === 0) return null;
    return g - c.subtotal_centavos;
  });
  readonly whatsPedido = computed(() => enlaceWhatsApp(WHATSAPP, `Hola, quiero pagar mi pedido ${this.pedido()?.folio ?? ''}.`));

  constructor() {
    inject(Seo).poner({ titulo: 'Finalizar compra', descripcion: 'Pago seguro en Sumar Herbal.', ruta: '/checkout', indexar: false });
    const u = this.sesion.usuario();
    if (u) this.datos.patchValue({ nombre: u.nombre, email: u.email, telefono: u.telefono ?? '' });
    if (!this.navegador) return;
    this.recotizar();
    this.api.envio().subscribe({ next: (e) => this.gratisDesde.set(e.gratis_desde_centavos), error: () => {} });
    const reloj = setInterval(() => this.ahora.set(Date.now()), 15000);
    inject(DestroyRef).onDestroy(() => clearInterval(reloj));

    // Monta los botones de pago cuando el paso 3 ya está en pantalla.
    effect(() => {
      const c = this.config();
      const p = this.pedido();
      if (this.paso() !== 3 || !c || !p) return;
      const pp = this.paypalDiv();
      const ex = this.expressDiv();
      if (c.paypal_client_id && c.paypal_client_id !== 'simulado' && pp && !pp.nativeElement.childElementCount) this.montarPayPal(c, p, pp.nativeElement);
      if (c.stripe_llave_publicable && ex && !this.stripe) this.montarStripe(c, p);
    });
  }

  invalido(g: { get(n: string): { invalid: boolean; touched: boolean } | null }, n: string): boolean {
    const c = g.get(n);
    return !!c && c.invalid && c.touched;
  }

  private recotizar(): void {
    const lineas = this.carrito.paraApi();
    if (!lineas.length) return;
    this.api.cotizar(lineas).subscribe({
      next: (c) => {
        this.cotizacion.set(c);
        this.error.set(null);
      },
      error: (e) => {
        this.error.set(mensajeError(e));
        this.api.productos().subscribe((ps) => this.carrito.sincronizar(ps));
      },
    });
  }

  async siguiente(n: 1 | 2): Promise<void> {
    const g = n === 1 ? this.datos : this.envio;
    if (g.invalid) {
      g.markAllAsTouched();
      const primero = document.querySelector<HTMLElement>('[aria-invalid="true"]');
      primero?.focus();
      return;
    }
    if (n === 1) {
      this.paso.set(2);
      return;
    }
    this.trabajando.set(true);
    this.error.set(null);
    try {
      const d = this.datos.getRawValue();
      const pedido = await firstValueFrom(
        this.api.crearPedido({ lineas: this.carrito.paraApi(), cliente: d, envio: this.envio.getRawValue() }),
      );
      recordarPedido(pedido.folio, d.email);
      this.pedido.set(pedido);
      this.cotizacion.set({
        lineas: [],
        subtotal_centavos: pedido.subtotal_centavos,
        envio_centavos: pedido.envio_centavos,
        total_centavos: pedido.total_centavos,
      });
      this.paso.set(3);
      this.config.set(await firstValueFrom(this.api.configPagos()));
    } catch (e) {
      this.error.set(mensajeError(e));
      this.recotizar();
    } finally {
      this.trabajando.set(false);
    }
  }

  private terminar(p: Pedido): void {
    this.carrito.vaciar();
    this.router.navigate(['/pedido', p.folio]);
  }

  private async montarPayPal(c: ConfigPagos, p: Pedido, contenedor: HTMLElement): Promise<void> {
    try {
      await cargarScript(
        `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(c.paypal_client_id!)}&currency=MXN&intent=capture&components=buttons&locale=es_MX`,
        { 'data-namespace': 'paypal' },
      );
      await window.paypal
        .Buttons({
          style: { layout: 'vertical', color: 'blue', shape: 'pill', label: 'paypal', height: 48 },
          createOrder: async () => (await firstValueFrom(this.api.paypalOrden(p.folio))).id,
          onApprove: async (data: { orderID: string }) => {
            this.pagando.set(true);
            try {
              await firstValueFrom(this.api.paypalCapturar(data.orderID));
              this.terminar(p);
            } catch (e) {
              this.error.set(mensajeError(e));
            } finally {
              this.pagando.set(false);
            }
          },
          onError: () => this.error.set('PayPal no pudo completar el pago. Intenta de nuevo o usa otro método.'),
        })
        .render(contenedor);
    } catch {
      this.error.set('No se pudo cargar PayPal. Revisa tu conexión.');
    }
  }

  private async montarStripe(c: ConfigPagos, p: Pedido): Promise<void> {
    try {
      await cargarScript('https://js.stripe.com/v3/');
      const { client_secret } = await firstValueFrom(this.api.stripeIntento(p.folio));
      this.stripe = window.Stripe(c.stripe_llave_publicable, { locale: 'es-419' });
      this.elementos = this.stripe.elements({
        clientSecret: client_secret,
        appearance: { theme: 'stripe', variables: { colorPrimary: '#7b5fc0', colorText: '#1a1428', borderRadius: '8px', fontFamily: 'system-ui, sans-serif' } },
      });
      const express = this.elementos.create('expressCheckout', { paymentMethods: { googlePay: 'auto', applePay: 'auto', link: 'never', paypal: 'never' } });
      express.on('confirm', () => this.confirmarStripe(p));
      express.mount(this.expressDiv()!.nativeElement);
      const tarjeta = this.elementos.create('payment', { layout: 'tabs', wallets: { googlePay: 'never', applePay: 'never' } });
      tarjeta.mount(this.tarjetaDiv()!.nativeElement);
      this.stripeListo.set(true);
    } catch (e) {
      this.error.set(mensajeError(e) || 'No se pudo cargar Google Pay.');
    }
  }

  async pagarSimulado(p: Pedido): Promise<void> {
    this.pagando.set(true);
    try {
      const { id } = await firstValueFrom(this.api.paypalOrden(p.folio));
      await firstValueFrom(this.api.paypalCapturar(id));
      this.terminar(p);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.pagando.set(false);
    }
  }

  pagarTarjeta(): void {
    const p = this.pedido();
    if (p) this.confirmarStripe(p);
  }

  private async confirmarStripe(p: Pedido): Promise<void> {
    this.pagando.set(true);
    const { error } = await this.stripe.confirmPayment({
      elements: this.elementos,
      confirmParams: { return_url: `${location.origin}/pedido/${p.folio}` },
      redirect: 'if_required',
    });
    this.pagando.set(false);
    if (error) {
      this.error.set(error.message ?? 'El pago no se completó.');
      return;
    }
    // El webhook de Stripe marca la orden como pagada; la página del pedido espera la confirmación.
    this.terminar(p);
  }
}
