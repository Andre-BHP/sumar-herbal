import { RenderMode, ServerRoute } from '@angular/ssr';

declare const API_URL: string;

/** Inicio, catálogo, cada producto y las páginas de texto se prerenderizan (SSG). */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'catalogo', renderMode: RenderMode.Prerender },
  {
    path: 'producto/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      const r = await fetch(`${API_URL}/api/productos`);
      if (!r.ok) throw new Error(`No se pudo leer el catálogo para prerenderizar: ${r.status}`);
      const productos = (await r.json()) as { slug: string }[];
      return productos.map((p) => ({ slug: p.slug }));
    },
  },
  { path: 'nosotros', renderMode: RenderMode.Prerender },
  {
    path: 'legal/:doc',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => ['privacidad', 'terminos', 'envios'].map((doc) => ({ doc })),
  },
  { path: '**', renderMode: RenderMode.Client },
];
