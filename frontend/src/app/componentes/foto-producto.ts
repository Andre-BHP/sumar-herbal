import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { API } from '../nucleo/api';

const ANCHOS = [360, 720, 1080];

/** Foto 4:5 de producto en AVIF y WebP. `imagen` es la ruta base sin tamaño ni extensión. */
@Component({
  selector: 'app-foto-producto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (base(); as b) {
      <picture>
        <source type="image/avif" [attr.srcset]="srcset(b, 'avif')" [attr.sizes]="sizes()" />
        <source type="image/webp" [attr.srcset]="srcset(b, 'webp')" [attr.sizes]="sizes()" />
        <img
          [src]="b + '-720.webp'"
          [alt]="alt()"
          width="1200"
          height="1500"
          [attr.loading]="prioridad() ? 'eager' : 'lazy'"
          [attr.fetchpriority]="prioridad() ? 'high' : null"
          decoding="async"
        />
      </picture>
    } @else {
      <div class="sin-foto" role="img" [attr.aria-label]="alt()">
        <span>Foto en camino</span>
      </div>
    }
  `,
  styles: `
    :host { display: block; aspect-ratio: 4 / 5; }
    picture, img { width: 100%; height: 100%; object-fit: contain; }
    .sin-foto { width: 100%; height: 100%; display: grid; place-items: center; color: var(--muted); font-size: var(--t-xs); font-family: var(--f-mono); }
  `,
})
export class FotoProducto {
  readonly imagen = input<string | null>(null);
  readonly alt = input.required<string>();
  readonly sizes = input('(min-width: 1024px) 300px, (min-width: 720px) 30vw, 46vw');
  readonly prioridad = input(false);

  readonly base = computed(() => {
    const i = this.imagen();
    if (!i) return null;
    return i.startsWith('/media/') ? API + i : i;
  });

  srcset(base: string, ext: string): string {
    return ANCHOS.map((w) => `${base}-${w}.${ext} ${w}w`).join(', ');
  }
}
