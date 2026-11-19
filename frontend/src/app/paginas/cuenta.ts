import { ChangeDetectionStrategy, Component, PLATFORM_ID, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Api, mensajeError } from '../nucleo/api';
import { SesionStore } from '../nucleo/sesion';
import { Seo } from '../nucleo/seo';
import { Pedido } from '../nucleo/modelos';
import { EstadoPedidoPipe, FechaPipe, PesosPipe } from '../nucleo/formato';

@Component({
  selector: 'app-cuenta',
  imports: [ReactiveFormsModule, RouterLink, PesosPipe, EstadoPedidoPipe, FechaPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="contenedor caja">
      @if (sesion.usuario(); as u) {
        <p class="antetitulo">Mi cuenta</p>
        <h1>Hola, <em>{{ u.nombre.split(' ')[0] }}</em></h1>
        <div class="acciones">
          @if (sesion.esAdmin()) { <a routerLink="/admin" class="boton boton-primario">Ir a la administración</a> }
          <button type="button" class="boton boton-secundario" (click)="salir()">Cerrar sesión</button>
        </div>
        <section aria-labelledby="t-pedidos">
          <h2 id="t-pedidos">Mis pedidos</h2>
          @if (pedidos(); as lista) {
            @if (lista.length) {
              <ul class="pedidos">
                @for (p of lista; track p.folio) {
                  <li>
                    <a [routerLink]="['/pedido', p.folio]" (click)="recordar(p)">
                      <span class="mono">{{ p.folio }}</span>
                      <span class="estado" [attr.data-estado]="p.estado">{{ p.estado | estadoPedido }}</span>
                      <span class="precio">{{ p.total_centavos | pesos }}</span>
                      <span class="fecha">{{ p.creado_en | fecha }}</span>
                    </a>
                  </li>
                }
              </ul>
            } @else {
              <p class="sub">Aún no tienes pedidos. <a routerLink="/catalogo">Ver catálogo</a></p>
            }
          } @else {
            <div class="esqueleto" style="height: 120px"></div>
          }
        </section>
      } @else {
        <p class="antetitulo">Cuenta</p>
        <h1>{{ modo() === 'entrar' ? 'Entra a tu' : 'Crea tu' }} <em>cuenta</em></h1>
        @if (vencida()) { <p class="sub" role="status">Tu sesión venció. Entra de nuevo.</p> }
        <div class="pestanas" role="tablist">
          <button type="button" role="tab" [attr.aria-selected]="modo() === 'entrar'" (click)="modo.set('entrar')">Entrar</button>
          <button type="button" role="tab" [attr.aria-selected]="modo() === 'registro'" (click)="modo.set('registro')">Crear cuenta</button>
        </div>
        <form class="form" [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          @if (modo() === 'registro') {
            <div class="campo"><label for="nombre">Nombre</label><input id="nombre" formControlName="nombre" autocomplete="name" /></div>
          }
          <div class="campo"><label for="email">Correo</label><input id="email" type="email" formControlName="email" autocomplete="email" /></div>
          <div class="campo"><label for="password">Contraseña</label>
            <input id="password" type="password" formControlName="password" [attr.autocomplete]="modo() === 'entrar' ? 'current-password' : 'new-password'" aria-describedby="ayuda-pass" />
            @if (modo() === 'registro') { <span id="ayuda-pass" class="ayuda">Mínimo 8 caracteres.</span> }
          </div>
          @if (error()) { <p class="aviso-error" role="alert">{{ error() }}</p> }
          <button class="boton boton-primario" type="submit" [disabled]="enviando()">{{ modo() === 'entrar' ? 'Entrar' : 'Crear cuenta' }}</button>
          <p class="ayuda">No necesitas cuenta para comprar. Con cuenta ves todos tus pedidos en un solo lugar.</p>
        </form>
      }
    </div>
  `,
  styles: `
    .caja { display: grid; gap: var(--s-5); padding-block: var(--s-12); max-width: 760px; }
    h1 { font-size: var(--t-2xl); }
    h2 { font-size: var(--t-xl); margin: var(--s-6) 0 var(--s-4); }
    .sub { color: var(--muted); }
    .ayuda { color: var(--muted); font-size: var(--t-xs); }
    .acciones { display: flex; gap: var(--s-3); flex-wrap: wrap; }
    .pestanas { display: inline-flex; border: 1px solid var(--linea-fuerte); border-radius: var(--r-pill); padding: 3px; width: fit-content; }
    .pestanas button { min-height: 40px; padding: 0 var(--s-5); border: 0; border-radius: var(--r-pill); background: none; cursor: pointer; font-weight: 500; }
    .pestanas [aria-selected='true'] { background: var(--dark); color: var(--white); }
    .form { display: grid; gap: var(--s-4); max-width: 420px; }
    .pedidos { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--s-2); }
    .pedidos a { display: grid; grid-template-columns: 1fr auto; gap: var(--s-1) var(--s-4); padding: var(--s-4); border-radius: var(--r-md); background: var(--white); border: 1px solid var(--linea); color: var(--dark); text-decoration: none; }
    .pedidos a:hover { border-color: var(--lav); }
    .mono { font-family: var(--f-mono); font-weight: 600; }
    .fecha { font-size: var(--t-xs); color: var(--muted); }
    .estado { justify-self: end; font-size: var(--t-xs); font-weight: 600; }
    .estado[data-estado='pagada'], .estado[data-estado='enviada'] { color: var(--lav-dark); }
  `,
})
export class Cuenta {
  readonly sesion = inject(SesionStore);
  private api = inject(Api);
  private router = inject(Router);
  private ruta = inject(ActivatedRoute);
  private navegador = isPlatformBrowser(inject(PLATFORM_ID));
  readonly modo = signal<'entrar' | 'registro'>('entrar');
  readonly error = signal<string | null>(null);
  readonly enviando = signal(false);
  readonly pedidos = signal<Pedido[] | null>(null);
  readonly vencida = signal(this.ruta.snapshot.queryParamMap.has('vencida'));

  readonly form = inject(FormBuilder).nonNullable.group({
    nombre: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  constructor() {
    inject(Seo).poner({ titulo: 'Mi cuenta', descripcion: 'Entra a tu cuenta de Sumar Herbal.', ruta: '/cuenta', indexar: false });
    effect(() => {
      if (this.navegador && this.sesion.usuario() && this.pedidos() === null) {
        this.api.misPedidos().subscribe({ next: (p) => this.pedidos.set(p), error: () => this.pedidos.set([]) });
      }
    });
  }

  async enviar(): Promise<void> {
    const v = this.form.getRawValue();
    if (this.form.invalid || (this.modo() === 'registro' && (v.nombre.trim().length < 2 || v.password.length < 8))) {
      this.error.set(this.modo() === 'registro' ? 'Escribe tu nombre, un correo válido y una contraseña de 8 caracteres o más.' : 'Escribe tu correo y tu contraseña.');
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    try {
      const s = await firstValueFrom(
        this.modo() === 'entrar' ? this.api.login(v.email, v.password) : this.api.registro({ nombre: v.nombre, email: v.email, password: v.password }),
      );
      this.sesion.guardar(s);
      this.form.reset();
      const volver = this.ruta.snapshot.queryParamMap.get('volver');
      if (volver?.startsWith('/') && !volver.startsWith('//')) this.router.navigateByUrl(volver);
      else if (s.usuario.rol === 'admin') this.router.navigate(['/admin']);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.enviando.set(false);
    }
  }

  recordar(p: Pedido): void {
    const email = this.sesion.usuario()?.email;
    if (email) {
      try {
        sessionStorage.setItem('sumar.pedido', JSON.stringify({ folio: p.folio, email }));
      } catch {
        /* sin almacenamiento */
      }
    }
  }

  salir(): void {
    this.sesion.cerrar();
    this.pedidos.set(null);
  }
}
