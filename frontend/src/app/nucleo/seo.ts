import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

declare const SITIO_URL: string;
export const SITIO = typeof SITIO_URL === 'string' ? SITIO_URL : 'https://sumarherbal.mx';

/** Título, descripción, canónica, Open Graph y JSON-LD por página (se prerenderiza). */
@Injectable({ providedIn: 'root' })
export class Seo {
  private titulo = inject(Title);
  private meta = inject(Meta);
  private doc = inject(DOCUMENT);

  poner(opciones: { titulo: string; descripcion: string; ruta: string; imagen?: string; jsonld?: object | object[]; indexar?: boolean }): void {
    const titulo = opciones.titulo.includes('Sumar Herbal') ? opciones.titulo : `${opciones.titulo} | Sumar Herbal`;
    const url = SITIO + opciones.ruta;
    const imagen = opciones.imagen ? (opciones.imagen.startsWith('http') ? opciones.imagen : SITIO + opciones.imagen) : `${SITIO}/img/marca/icono-512.png`;
    this.titulo.setTitle(titulo);
    this.meta.updateTag({ name: 'description', content: opciones.descripcion });
    this.meta.updateTag({ name: 'robots', content: opciones.indexar === false ? 'noindex, nofollow' : 'index, follow' });
    this.meta.updateTag({ property: 'og:title', content: titulo });
    this.meta.updateTag({ property: 'og:description', content: opciones.descripcion });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:image', content: imagen });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:locale', content: 'es_MX' });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });

    let canon = this.doc.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canon) {
      canon = this.doc.createElement('link');
      canon.rel = 'canonical';
      this.doc.head.appendChild(canon);
    }
    canon.href = url;

    this.doc.querySelectorAll('script[data-jsonld]').forEach((s) => s.remove());
    const bloques = opciones.jsonld ? (Array.isArray(opciones.jsonld) ? opciones.jsonld : [opciones.jsonld]) : [];
    for (const b of bloques) {
      const s = this.doc.createElement('script');
      s.type = 'application/ld+json';
      s.setAttribute('data-jsonld', '');
      s.textContent = JSON.stringify(b).replace(/</g, '\\u003c');
      this.doc.head.appendChild(s);
    }
  }
}

export const NEGOCIO = {
  '@context': 'https://schema.org',
  '@type': ['LocalBusiness', 'Store'],
  '@id': `${SITIO}/#negocio`,
  name: 'Sumar Herbal',
  url: SITIO,
  logo: `${SITIO}/img/marca/icono-512.png`,
  image: `${SITIO}/img/marca/icono-512.png`,
  telephone: '+52 33 1616 0675',
  email: 'sumar.natural@gmail.com',
  address: { '@type': 'PostalAddress', addressLocality: 'Zapopan', addressRegion: 'Jalisco', addressCountry: 'MX' },
  areaServed: 'MX',
  sameAs: ['https://www.instagram.com/sumar.herbal/'],
  priceRange: '$$',
};
