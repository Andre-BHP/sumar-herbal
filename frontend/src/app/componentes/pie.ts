import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CORREO, INSTAGRAM, LEYENDA, WHATSAPP } from '../nucleo/modelos';
import { Lamina } from './lamina';

/** Pie que demuestra que el negocio es real (dis-052). */
@Component({
  selector: 'app-pie',
  imports: [RouterLink, Lamina],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="pie">
      <app-lamina tipo="espiga" class="orn" />
      <div class="contenedor rejilla">
        <div class="marca">
          <p class="nombre">Sumar <em>Herbal</em></p>
          <p>Productos naturistas hechos en Zapopan, Jalisco. Microdosis, tinturas, CBD, aromaterapia y cuidado personal.</p>
          <p class="leyenda-pie">{{ leyenda }}</p>
        </div>
        <div>
          <h2>Visítanos</h2>
          <p>Zapopan, Jalisco</p>
          <p><a routerLink="/nosotros" fragment="donde">Puntos de venta y bazares</a></p>
          <p>Envíos a todo México</p>
        </div>
        <div>
          <h2>Información</h2>
          <ul>
            <li><a routerLink="/catalogo">Catálogo</a></li>
            <li><a routerLink="/rastrear">Rastrear pedido</a></li>
            <li><a routerLink="/legal/envios">Envíos y devoluciones</a></li>
            <li><a routerLink="/legal/privacidad">Aviso de privacidad</a></li>
            <li><a routerLink="/legal/terminos">Términos y condiciones</a></li>
          </ul>
        </div>
        <div>
          <h2>Contacto</h2>
          <ul>
            <li><a [href]="'https://wa.me/' + whatsapp" target="_blank" rel="noopener">WhatsApp 33 1616 0675</a></li>
            <li><a [href]="'mailto:' + correo">{{ correo }}</a></li>
            <li><a [href]="instagram" target="_blank" rel="noopener">Instagram @sumar.herbal</a></li>
          </ul>
          <p class="pagos">Pagos seguros con PayPal y Google Pay</p>
        </div>
      </div>
      <div class="contenedor final">
        <p>&copy; {{ anio }} Sumar Herbal. Precios en pesos mexicanos con IVA incluido.</p>
      </div>
    </footer>
  `,
  styles: `
    .pie { position: relative; overflow: hidden; margin-top: var(--s-seccion); background: var(--dark); color: #e9e4f5; padding: var(--s-16) 0 var(--s-6); }
    .orn { position: absolute; right: -110px; top: -20px; width: 220px; height: 440px; color: #2f2547; }
    .rejilla { position: relative; display: grid; gap: var(--s-10); grid-template-columns: 1fr; }
    @media (min-width: 720px) { .rejilla { grid-template-columns: 1.6fr 1fr 1fr 1.2fr; } }
    .nombre { font-family: var(--f-display); font-size: var(--t-xl); color: var(--white); margin-bottom: var(--s-3); }
    .nombre em { font-style: italic; color: #c9b8f2; }
    h2 { font-family: var(--f-mono); font-size: var(--t-xs); letter-spacing: 0.08em; text-transform: uppercase; color: #b9b0cf; margin-bottom: var(--s-3); font-weight: 500; }
    p, li { font-size: var(--t-sm); margin-bottom: var(--s-2); }
    ul { list-style: none; margin: 0; padding: 0; }
    a { color: #e9e4f5; }
    a:hover { color: var(--white); }
    .leyenda-pie { margin-top: var(--s-4); font-size: var(--t-xs); color: #b9b0cf; max-width: 46ch; }
    .pagos { color: #b9b0cf; font-size: var(--t-xs); margin-top: var(--s-4); }
    .final { position: relative; margin-top: var(--s-10); padding-top: var(--s-4); border-top: 1px solid #3b3150; }
    .final p { font-size: var(--t-xs); color: #b9b0cf; }
  `,
})
export class Pie {
  readonly leyenda = LEYENDA;
  readonly whatsapp = WHATSAPP;
  readonly correo = CORREO;
  readonly instagram = INSTAGRAM;
  readonly anio = new Date().getFullYear();
}
