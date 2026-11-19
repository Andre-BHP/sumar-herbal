import { ChangeDetectionStrategy, Component, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Api } from '../nucleo/api';
import { Seo } from '../nucleo/seo';
import { LINEAS, Producto } from '../nucleo/modelos';
import { coincide } from '../nucleo/busqueda';
import { pesos } from '../nucleo/formato';
import { TarjetaProducto } from '../componentes/tarjeta-producto';

type Orden = 'destacados' | 'precio-asc' | 'precio-desc' | 'nombre';

@Component({
  selector: 'app-catalogo',
  imports: [TarjetaProducto],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="contenedor">
      <header class="cabeza">
        <p class="antetitulo">Catálogo</p>
        <h1>Todo lo que <em>sumamos</em></h1>
        <p class="sub">{{ todos().length }} productos naturistas. Filtra por línea, por objetivo o busca por nombre.</p>
      </header>

      <div class="herramientas">
        <div class="buscar">
          <label for="q" class="solo-lectores">Buscar producto</label>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
          <input id="q" type="search" placeholder="Buscar: lavanda, relax, CBD..." [value]="q()" (input)="q.set($any($event.target).value)" autocomplete="off" />
        </div>
        <button type="button" class="boton boton-secundario ver-filtros" (click)="filtrosAbiertos.set(!filtrosAbiertos())" [attr.aria-expanded]="filtrosAbiertos()" aria-controls="filtros">
          Filtros{{ filtrosActivos() ? ' (' + filtrosActivos() + ')' : '' }}
        </button>
        <div class="modo" role="group" aria-label="Vista">
          <button type="button" [attr.aria-pressed]="modo() === 'cuadricula'" (click)="cambiarModo('cuadricula')">Cuadrícula</button>
          <button type="button" [attr.aria-pressed]="modo() === 'lista'" (click)="cambiarModo('lista')">Lista</button>
        </div>
      </div>

      <div class="cuerpo">
        <aside class="filtros" id="filtros" aria-label="Filtros" [class.abiertos]="filtrosAbiertos()">
          <fieldset>
            <legend>Línea</legend>
            <div class="opciones">
              <button type="button" class="opcion" [attr.aria-pressed]="!linea()" (click)="ponerLinea(null)">Todas</button>
              @for (l of lineas; track l.nombre) {
                <button type="button" class="opcion" [attr.aria-pressed]="linea() === l.nombre" (click)="ponerLinea(l.nombre)" [style.--punto]="l.color">
                  <span class="punto" aria-hidden="true"></span>{{ l.nombre }} <span class="n">{{ conteo()[l.nombre] ?? 0 }}</span>
                </button>
              }
            </div>
          </fieldset>
          @if (objetivos().length) {
            <fieldset>
              <legend>Objetivo de bienestar</legend>
              <div class="opciones">
                <button type="button" class="opcion" [attr.aria-pressed]="!objetivo()" (click)="objetivo.set(null)">Todos</button>
                @for (o of objetivos(); track o) {
                  <button type="button" class="opcion" [attr.aria-pressed]="objetivo() === o" (click)="objetivo.set(o)">{{ o }}</button>
                }
              </div>
            </fieldset>
          }
          <fieldset>
            <legend><label for="precio">Precio máximo: <span class="precio">{{ precioTexto() }}</span></label></legend>
            <input id="precio" type="range" [min]="minPrecio()" [max]="maxPrecio()" step="1000" [value]="precioMax() ?? maxPrecio()" (input)="precioMax.set(+$any($event.target).value)" />
          </fieldset>
          <fieldset>
            <legend><label for="orden">Ordenar</label></legend>
            <select id="orden" [value]="orden()" (change)="orden.set($any($event.target).value)">
              <option value="destacados">Destacados</option>
              <option value="precio-asc">Precio: menor a mayor</option>
              <option value="precio-desc">Precio: mayor a menor</option>
              <option value="nombre">Nombre</option>
            </select>
          </fieldset>
        </aside>

        <section aria-labelledby="resultado">
          <h2 class="solo-lectores">Productos</h2>
          <p id="resultado" class="resultado" aria-live="polite">{{ filtrados().length }} {{ filtrados().length === 1 ? 'producto' : 'productos' }}</p>
          @if (cargando()) {
            <div class="rejilla">
              @for (n of [1, 2, 3, 4, 5, 6]; track n) { <div class="esqueleto" style="aspect-ratio: 4 / 6"></div> }
            </div>
          } @else if (filtrados().length) {
            <div class="rejilla" [class.lista]="modo() === 'lista'">
              @for (p of filtrados(); track p.id; let i = $index) {
                <app-tarjeta-producto [producto]="p" [modo]="modo()" [prioridad]="i < 2" />
              }
            </div>
          } @else {
            <div class="vacio">
              <p>No encontramos productos con esos filtros.</p>
              <button type="button" class="boton boton-secundario" (click)="limpiar()">Quitar filtros</button>
            </div>
          }
        </section>
      </div>
    </div>
  `,
  styles: `
    .cabeza { padding: var(--s-10) 0 var(--s-6); display: grid; gap: var(--s-2); }
    h1 { font-size: var(--t-3xl); }
    .sub { color: var(--muted); max-width: 52ch; }
    .herramientas { display: flex; gap: var(--s-3); flex-wrap: wrap; align-items: center; justify-content: space-between; padding: var(--s-4) 0; border-block: 1px solid var(--linea); margin-bottom: var(--s-6); }
    .buscar { position: relative; flex: 1 1 280px; max-width: 460px; }
    .buscar svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--muted); }
    .buscar input { width: 100%; min-height: 48px; padding: 0 var(--s-4) 0 42px; border-radius: var(--r-pill); border: 1.5px solid rgb(26 20 40 / 0.18); background: var(--white); }
    .modo { display: inline-flex; border: 1px solid var(--linea-fuerte); border-radius: var(--r-pill); padding: 3px; }
    .modo button { min-height: 40px; padding: 0 var(--s-4); border: 0; border-radius: var(--r-pill); background: none; cursor: pointer; font-size: var(--t-sm); font-weight: 500; }
    .modo button[aria-pressed='true'] { background: var(--dark); color: var(--white); }
    .ver-filtros { display: none; }
    @media (max-width: 959px) { .ver-filtros { display: inline-flex; } .filtros { display: none; } .filtros.abiertos { display: block; } }
    .cuerpo { display: grid; gap: var(--s-8); grid-template-columns: 1fr; }
    @media (min-width: 960px) { .cuerpo { grid-template-columns: 240px 1fr; } .filtros { position: sticky; top: 88px; align-self: start; } }
    fieldset { border: 0; margin: 0 0 var(--s-6); padding: 0; min-width: 0; }
    legend { font-family: var(--f-mono); font-size: var(--t-xs); letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); margin-bottom: var(--s-3); }
    .opciones { display: flex; flex-wrap: wrap; gap: var(--s-2); }
    @media (min-width: 960px) { .opciones { flex-direction: column; align-items: flex-start; gap: 2px; } }
    .opcion { display: inline-flex; align-items: center; gap: var(--s-2); min-height: 40px; padding: 0 var(--s-3); border: 1px solid var(--linea); border-radius: var(--r-pill); background: var(--white); cursor: pointer; font-size: var(--t-sm); text-align: left; }
    @media (min-width: 960px) { .opcion { border-color: transparent; background: none; padding: 0 var(--s-2); width: 100%; } }
    .opcion[aria-pressed='true'] { background: var(--lav-light); border-color: var(--lav); font-weight: 600; }
    .punto { width: 8px; height: 8px; border-radius: 50%; background: var(--punto); border: 1px solid rgb(26 20 40 / 0.15); }
    .n { font-family: var(--f-mono); font-size: var(--t-xs); color: var(--muted); }
    input[type='range'] { width: 100%; accent-color: var(--lav); }
    select { width: 100%; min-height: 44px; padding: 0 var(--s-3); border-radius: var(--r-sm); border: 1.5px solid rgb(26 20 40 / 0.18); background: var(--white); }
    .resultado { font-size: var(--t-sm); color: var(--muted); margin-bottom: var(--s-4); }
    .rejilla { display: grid; gap: var(--s-4); grid-template-columns: repeat(2, minmax(0, 1fr)); }
    @media (min-width: 720px) { .rejilla { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--s-6); } }
    .rejilla.lista { grid-template-columns: 1fr; gap: var(--s-3); }
    .vacio { display: grid; gap: var(--s-4); justify-items: start; padding: var(--s-12) 0; color: var(--muted); }
  `,
})
export class Catalogo {
  private api = inject(Api);
  private ruta = inject(ActivatedRoute);
  private router = inject(Router);
  private navegador = isPlatformBrowser(inject(PLATFORM_ID));
  readonly lineas = LINEAS;

  private datos = toSignal(
    this.api.productos().pipe(
      map((p) => ({ ok: true, p })),
      catchError(() => of({ ok: false, p: [] as Producto[] })),
    ),
  );
  readonly cargando = computed(() => this.datos() === undefined);
  readonly todos = computed(() => this.datos()?.p ?? []);

  readonly q = signal('');
  readonly linea = toSignal(this.ruta.queryParamMap.pipe(map((m) => m.get('linea'))), { initialValue: null });
  readonly objetivo = signal<string | null>(null);
  readonly precioMax = signal<number | null>(null);
  readonly orden = signal<Orden>('destacados');
  readonly modo = signal<'cuadricula' | 'lista'>('cuadricula');
  readonly filtrosAbiertos = signal(false);
  readonly filtrosActivos = computed(() => [this.linea(), this.objetivo(), this.precioMax()].filter((v) => v != null).length);

  readonly conteo = computed(() => {
    const c: Record<string, number> = {};
    for (const p of this.todos()) c[p.linea] = (c[p.linea] ?? 0) + 1;
    return c;
  });
  readonly objetivos = computed(() => [...new Set(this.todos().map((p) => p.objetivo).filter(Boolean))].sort());
  readonly minPrecio = computed(() => Math.floor(Math.min(...this.todos().map((p) => p.precio_centavos), 10000) / 1000) * 1000);
  readonly maxPrecio = computed(() => Math.ceil(Math.max(...this.todos().map((p) => p.precio_centavos), 10000) / 1000) * 1000);
  readonly precioTexto = computed(() => pesos(this.precioMax() ?? this.maxPrecio()));

  readonly filtrados = computed(() => {
    const q = this.q();
    const l = this.linea();
    const o = this.objetivo();
    const max = this.precioMax();
    const lista = this.todos().filter(
      (p) =>
        (!l || p.linea === l) &&
        (!o || p.objetivo === o) &&
        (max == null || p.precio_centavos <= max) &&
        coincide(q, `${p.nombre} ${p.linea} ${p.objetivo} ${p.descripcion}`),
    );
    switch (this.orden()) {
      case 'precio-asc':
        return [...lista].sort((a, b) => a.precio_centavos - b.precio_centavos);
      case 'precio-desc':
        return [...lista].sort((a, b) => b.precio_centavos - a.precio_centavos);
      case 'nombre':
        return [...lista].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      default:
        return [...lista].sort((a, b) => Number(b.destacado) - Number(a.destacado));
    }
  });

  constructor() {
    inject(Seo).poner({
      titulo: 'Catálogo de productos naturistas',
      descripcion: 'Microdosis, tinturas 13+1, extractos de CBD, aromaterapia y cuidado personal. Compra en línea con envío a todo México.',
      ruta: '/catalogo',
    });
    if (this.navegador) {
      try {
        const m = localStorage.getItem('sumar.vista');
        if (m === 'lista' || m === 'cuadricula') this.modo.set(m);
      } catch {
        /* sin almacenamiento */
      }
    }
    effect(() => {
      const d = this.datos();
      if (d && !d.ok && this.navegador) console.warn('No se pudo cargar el catálogo');
    });
  }

  ponerLinea(l: string | null): void {
    this.router.navigate([], { queryParams: { linea: l }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  cambiarModo(m: 'cuadricula' | 'lista'): void {
    this.modo.set(m);
    try {
      localStorage.setItem('sumar.vista', m);
    } catch {
      /* sin almacenamiento */
    }
  }

  limpiar(): void {
    this.q.set('');
    this.objetivo.set(null);
    this.precioMax.set(null);
    this.ponerLinea(null);
  }
}
