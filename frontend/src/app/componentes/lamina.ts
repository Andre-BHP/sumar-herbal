import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Láminas botánicas en trazo de un color, dibujadas para Sumar (no son copias de láminas antiguas).
 * Se usan detrás del frasco y como ornamento. Decorativas: aria-hidden.
 */
@Component({
  selector: 'app-lamina',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    @switch (tipo()) {
      @case ('espiga') {
        <svg viewBox="0 0 200 400" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
          <path class="trazo" d="M100 395 C98 300 102 200 100 40" />
          @for (y of [60, 80, 100, 120, 140, 160, 180]; track y) {
            <ellipse class="trazo" [attr.cx]="92" [attr.cy]="y" rx="7" ry="11" transform-origin="center" [attr.transform]="'rotate(-25 92 ' + y + ')'" />
            <ellipse class="trazo" [attr.cx]="108" [attr.cy]="y + 8" rx="7" ry="11" [attr.transform]="'rotate(25 108 ' + (y + 8) + ')'" />
          }
          <path class="trazo" d="M100 260 C80 250 55 255 40 275 C60 280 85 275 100 260 Z" />
          <path class="trazo" d="M100 300 C122 288 148 292 162 312 C140 318 116 312 100 300 Z" />
          <path class="trazo" d="M100 340 C84 332 64 336 54 352" />
        </svg>
      }
      @case ('rama') {
        <svg viewBox="0 0 300 300" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
          <path class="trazo" d="M20 290 C80 220 150 160 280 30" />
          @for (h of hojas; track $index) {
            <path class="trazo" [attr.d]="h" />
          }
        </svg>
      }
      @default {
        <svg viewBox="0 0 240 240" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
          <circle class="trazo" cx="120" cy="120" r="14" />
          @for (a of [0, 72, 144, 216, 288]; track a) {
            <path class="trazo" [attr.transform]="'rotate(' + a + ' 120 120)'" d="M120 106 C100 80 104 46 120 30 C136 46 140 80 120 106 Z M120 100 L120 44" />
          }
          <path class="trazo" d="M120 134 C118 170 124 200 120 236" />
          <path class="trazo" d="M121 190 C140 176 162 178 176 192 C158 202 138 200 121 190 Z" />
        </svg>
      }
    }
  `,
  styles: `
    :host { display: block; color: var(--lav); }
    svg { width: 100%; height: 100%; overflow: visible; }
  `,
})
export class Lamina {
  readonly tipo = input<'espiga' | 'rama' | 'flor'>('rama');
  readonly hojas = [
    'M70 236 C50 220 46 196 56 176 C72 190 78 214 70 236 Z',
    'M80 226 C104 230 124 220 134 200 C112 196 92 206 80 226 Z',
    'M120 186 C100 168 98 142 110 124 C124 140 128 164 120 186 Z',
    'M132 174 C156 178 178 168 188 148 C166 144 146 154 132 174 Z',
    'M172 134 C154 114 154 90 166 72 C180 88 182 112 172 134 Z',
    'M186 120 C210 122 230 110 238 90 C216 88 198 100 186 120 Z',
    'M226 82 C214 64 216 44 228 30 C238 46 238 66 226 82 Z',
  ];
}
