import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Api } from '../nucleo/api';
import { Seo, NEGOCIO, SITIO } from '../nucleo/seo';
import { Producto } from '../nucleo/modelos';
import { TarjetaProducto } from '../componentes/tarjeta-producto';
import { FotoProducto } from '../componentes/foto-producto';
import { Lamina } from '../componentes/lamina';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, TarjetaProducto, FotoProducto, Lamina],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="heroe contenedor" aria-labelledby="titular">
      <h1 id="titular" class="titular">
        <span class="parte uno">Suma <em>salud</em></span>
        <span class="parte dos">a tu vida</span>
      </h1>
      <div class="frasco">
        <app-lamina tipo="rama" class="lamina" />
        <app-foto-producto imagen="/img/productos/microdosis-relax" alt="Frasco de Microdosis Relax de Sumar Herbal" [prioridad]="true" sizes="(min-width: 900px) 380px, 70vw" />
      </div>
      <div class="lado">
        <p class="sub">Microdosis, tinturas, CBD y aromaterapia hechos en Zapopan para acompañar tu rutina de bienestar.</p>
        <div class="cta">
          <a routerLink="/catalogo" class="boton boton-primario">Ver catálogo</a>
          <a routerLink="/nosotros" class="boton boton-secundario">Conócenos</a>
        </div>
      </div>
    </section>

    <section class="contenedor seccion" aria-labelledby="t-lineas">
      <p class="antetitulo">Tres líneas</p>
      <h2 id="t-lineas">Elige por <em>cómo</em> lo quieres usar</h2>
      <div class="bento">
        <a class="caja grande" routerLink="/catalogo" [queryParams]="{ linea: 'Microdosis' }" style="--fondo: var(--fondo-microdosis); --punto: var(--green)">
          <div class="texto">
            <span class="chip">Microdosis</span>
            <h3>Gotas diarias, fórmulas por objetivo</h3>
            <p>Diez gotas después de cada alimento. Descanso, digestión, circulación y más.</p>
            <span class="ver">Ver microdosis</span>
          </div>
          <app-foto-producto class="foto" imagen="/img/productos/microdosis-colitis" alt="" sizes="(min-width: 900px) 320px, 50vw" />
        </a>
        <a class="caja" routerLink="/catalogo" [queryParams]="{ linea: 'Tinturas' }" style="--fondo: var(--fondo-tinturas); --punto: var(--lav)">
          <div class="texto">
            <span class="chip">Tinturas 13+1 y CBD</span>
            <h3>Trece plantas en un gotero</h3>
            <span class="ver">Ver tinturas</span>
          </div>
          <app-foto-producto class="foto" imagen="/img/productos/antioxidante-13-1" alt="" sizes="200px" />
        </a>
        <a class="caja" routerLink="/catalogo" [queryParams]="{ linea: 'Aromaterapia' }" style="--fondo: var(--fondo-aromaterapia); --punto: var(--teal)">
          <div class="texto">
            <span class="chip">Aromaterapia y cuidado personal</span>
            <h3>Roll-on, ungüento y desodorante</h3>
            <span class="ver">Ver aromaterapia</span>
          </div>
          <app-foto-producto class="foto" imagen="/img/productos/aromazen-lavanda-cbd" alt="" sizes="200px" />
        </a>
      </div>
    </section>

    <section class="contenedor seccion" aria-labelledby="t-vendidos">
      <div class="cabeza-seccion">
        <div>
          <p class="antetitulo">Lo más pedido</p>
          <h2 id="t-vendidos">Lo que más se <em>lleva</em></h2>
        </div>
        <a routerLink="/catalogo">Ver todo el catálogo</a>
      </div>
      <div class="rejilla">
        @for (p of vendidos(); track p.id; let i = $index) {
          <app-tarjeta-producto [producto]="p" />
        } @empty {
          @for (n of [1, 2, 3, 4]; track n) { <div class="esqueleto" style="aspect-ratio: 4 / 6"></div> }
        }
      </div>
    </section>

    <section class="pasos-fondo seccion" aria-labelledby="t-pasos">
      <div class="contenedor">
        <p class="antetitulo">Cómo comprar</p>
        <h2 id="t-pasos">Tres pasos y <em>listo</em></h2>
        <ol class="pasos">
          <li><span class="num">01</span><h3>Elige</h3><p>Agrega a tu bolsa. Sin cuenta, si así lo prefieres.</p></li>
          <li><span class="num">02</span><h3>Paga seguro</h3><p>Con PayPal, tarjeta o Google Pay. El total se calcula en nuestro servidor.</p></li>
          <li><span class="num">03</span><h3>Recibe y rastrea</h3><p>Te mandamos el número de guía por correo y puedes seguir tu pedido con tu folio.</p></li>
        </ol>
      </div>
    </section>
  `,
  styles: `
    .heroe { overflow-x: clip; display: grid; grid-template-columns: 1fr; gap: var(--s-4); padding-top: var(--s-8); padding-bottom: var(--s-12); align-items: center; }
    .titular { font-size: var(--t-3xl); display: contents; }
    .parte { display: block; font-size: var(--t-3xl); font-family: var(--f-display); line-height: 0.98; }
    .uno { grid-row: 1; }
    .frasco { grid-row: 2; position: relative; width: min(70vw, 340px); justify-self: center; }
    .dos { grid-row: 3; text-align: right; }
    .lado { grid-row: 4; display: grid; gap: var(--s-6); }
    .lamina { position: absolute; inset: -6% -30% 10% -30%; opacity: 0.38; }
    .frasco app-foto-producto { position: relative; }
    .sub { font-size: var(--t-lg); color: var(--muted); max-width: 40ch; }
    .cta { display: flex; flex-wrap: wrap; gap: var(--s-3); }
    .parte, .frasco, .lado { animation: sube var(--d-lenta) var(--ease-salida) both; }
    .frasco { animation-delay: 80ms; }
    .dos { animation-delay: 140ms; }
    .lado { animation-delay: 220ms; }
    @keyframes sube { from { opacity: 0; transform: translateY(18px); } }
    @media (min-width: 900px) {
      .heroe { grid-template-columns: 1fr minmax(300px, 380px) 1fr; grid-template-rows: auto auto; column-gap: var(--s-8); min-height: min(calc(100svh - 68px), 820px); padding-block: var(--s-8); }
      .uno { grid-row: 1; grid-column: 1; align-self: end; text-align: right; }
      .frasco { grid-row: 1 / span 2; grid-column: 2; width: 100%; }
      .dos { grid-row: 1; grid-column: 3; align-self: end; text-align: left; }
      .lado { grid-row: 2; grid-column: 3; align-self: start; }
    }
    .seccion { padding-top: var(--s-seccion); }
    h2 { font-size: var(--t-2xl); margin: var(--s-2) 0 var(--s-8); }
    .bento { display: grid; gap: var(--s-4); grid-template-columns: 1fr; }
    @media (min-width: 900px) { .bento { grid-template-columns: 1.4fr 1fr; grid-template-rows: 1fr 1fr; min-height: 560px; } .grande { grid-row: span 2; } }
    .caja { position: relative; display: grid; grid-template-columns: 1fr 40%; align-items: end; gap: var(--s-4); padding: var(--s-6); border-radius: var(--r-lg); background: var(--fondo); color: var(--dark); text-decoration: none; overflow: hidden; transition: box-shadow var(--d-media) var(--ease-salida); }
    .caja:hover { box-shadow: var(--sombra-2); }
    .caja:hover .foto { transform: translateY(-6px) rotate(-2deg); }
    .grande { grid-template-columns: 1fr; }
    .grande .foto { width: min(70%, 340px); justify-self: end; margin-top: calc(-1 * var(--s-8)); }
    .texto { display: grid; gap: var(--s-2); align-self: start; }
    h3 { font-size: var(--t-xl); }
    .texto p { color: var(--muted); max-width: 36ch; }
    .ver { margin-top: var(--s-2); font-weight: 600; font-size: var(--t-sm); color: var(--lav-dark); text-decoration: underline; text-underline-offset: 0.2em; }
    .foto { transition: transform var(--d-lenta) var(--ease-salida); }
    .cabeza-seccion { display: flex; justify-content: space-between; align-items: end; gap: var(--s-4); flex-wrap: wrap; margin-bottom: var(--s-8); }
    .cabeza-seccion h2 { margin-bottom: 0; }
    .rejilla { display: grid; gap: var(--s-4); grid-template-columns: repeat(2, minmax(0, 1fr)); }
    @media (min-width: 900px) { .rejilla { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--s-6); } }
    .pasos-fondo { margin-top: var(--s-seccion); padding-bottom: var(--s-seccion); background: var(--lav-light); }
    .pasos { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--s-8); grid-template-columns: 1fr; counter-reset: paso; }
    @media (min-width: 768px) { .pasos { grid-template-columns: repeat(3, 1fr); } }
    .pasos li { display: grid; gap: var(--s-2); padding-top: var(--s-4); border-top: 1px solid var(--linea-fuerte); }
    .num { font-family: var(--f-mono); color: var(--lav-dark); font-size: var(--t-sm); }
    .pasos p { color: var(--muted); }
  `,
})
export class Inicio {
  private api = inject(Api);
  readonly vendidos = toSignal(this.api.masVendidos(4).pipe(catchError(() => of([] as Producto[]))), { initialValue: [] as Producto[] });

  constructor() {
    inject(Seo).poner({
      titulo: 'Sumar Herbal | Productos naturistas en Zapopan',
      descripcion: 'Microdosis, tinturas, CBD, aromaterapia y cuidado personal hechos en Zapopan, Jalisco. Envíos a todo México. Paga con PayPal o Google Pay.',
      ruta: '/',
      jsonld: [NEGOCIO, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sumar Herbal', url: SITIO }],
    });
  }
}
