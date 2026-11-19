import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NEGOCIO, Seo } from '../nucleo/seo';
import { INSTAGRAM, WHATSAPP } from '../nucleo/modelos';
import { enlaceWhatsApp } from '../nucleo/formato';
import { FotoProducto } from '../componentes/foto-producto';
import { Lamina } from '../componentes/lamina';

@Component({
  selector: 'app-nosotros',
  imports: [RouterLink, FotoProducto, Lamina],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="contenedor historia">
      <div class="texto">
        <p class="antetitulo">Nosotros</p>
        <h1>Hecho en casa, en <em>Zapopan</em></h1>
        <p>Sumar Herbal nace en Zapopan, Jalisco, de la mano de Susana Pérez Marín y de su gusto por las plantas. Lo que empezó como fórmulas para la familia hoy son microdosis, tinturas, extractos de CBD, aromaterapia y productos de cuidado personal.</p>
        <p>Preparamos cada frasco en lotes pequeños, con plantas seleccionadas y etiquetas claras. Creemos en el bienestar como un hábito: algo que se suma, día con día, a tu rutina.</p>
        <a routerLink="/catalogo" class="boton boton-primario">Ver catálogo</a>
      </div>
      <div class="escena">
        <app-lamina tipo="flor" class="lamina" />
        <app-foto-producto imagen="/img/productos/revitalizador-13-1" alt="Frasco de Revitalizador 13+1" sizes="(min-width: 900px) 360px, 70vw" />
      </div>
    </section>

    <section class="contenedor donde" id="donde" aria-labelledby="t-donde">
      <h2 id="t-donde">Dónde <em>encontrarnos</em></h2>
      <div class="tarjetas">
        <div><h3>En línea</h3><p>Compra aquí con envío a todo México. Pagas con PayPal, tarjeta o Google Pay.</p></div>
        <div><h3>Bazares y ferias</h3><p>Participamos en bazares de Guadalajara y Zapopan. Anunciamos las fechas en <a [href]="instagram" target="_blank" rel="noopener">Instagram</a>.</p></div>
        <div><h3>Entregas en Zapopan</h3><p>¿Estás cerca? Escríbenos y acordamos un punto de entrega. <a [href]="whats" target="_blank" rel="noopener">WhatsApp 33 1616 0675</a></p></div>
      </div>
    </section>
  `,
  styles: `
    .historia { display: grid; gap: var(--s-10); grid-template-columns: 1fr; padding-block: var(--s-12); align-items: center; }
    @media (min-width: 900px) { .historia { grid-template-columns: 1.2fr 1fr; } }
    .texto { display: grid; gap: var(--s-5); justify-items: start; }
    .texto p { color: var(--muted); font-size: var(--t-lg); max-width: 56ch; }
    h1 { font-size: var(--t-3xl); }
    .escena { position: relative; background: var(--fondo-tinturas); border-radius: var(--r-lg); padding: var(--s-8); }
    .lamina { position: absolute; inset: 8%; opacity: 0.35; }
    .escena app-foto-producto { position: relative; max-width: 340px; margin-inline: auto; }
    .donde { padding-top: var(--s-seccion); }
    h2 { font-size: var(--t-2xl); margin-bottom: var(--s-8); }
    .tarjetas { display: grid; gap: var(--s-4); grid-template-columns: 1fr; }
    @media (min-width: 768px) { .tarjetas { grid-template-columns: repeat(3, 1fr); } }
    .tarjetas div { padding: var(--s-6); border-radius: var(--r-md); background: var(--lav-light); display: grid; gap: var(--s-2); align-content: start; }
    h3 { font-size: var(--t-xl); }
    .tarjetas p { color: var(--muted); }
  `,
})
export class Nosotros {
  readonly instagram = INSTAGRAM;
  readonly whats = enlaceWhatsApp(WHATSAPP, 'Hola, quiero acordar una entrega en Zapopan.');
  constructor() {
    inject(Seo).poner({
      titulo: 'Nosotros y dónde encontrarnos',
      descripcion: 'Sumar Herbal nace en Zapopan, Jalisco. Conoce nuestra historia y dónde comprar nuestros productos naturistas.',
      ruta: '/nosotros',
      jsonld: NEGOCIO,
    });
  }
}
