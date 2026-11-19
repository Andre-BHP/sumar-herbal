import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Encabezado } from './componentes/encabezado';
import { Pie } from './componentes/pie';
import { CajonCarrito } from './componentes/cajon-carrito';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Encabezado, Pie, CajonCarrito],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="saltar" href="#contenido">Saltar al contenido</a>
    <app-encabezado />
    <main id="contenido" tabindex="-1">
      <router-outlet />
    </main>
    <app-pie />
    <app-cajon-carrito />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100dvh; }
    main { flex: 1; outline: none; }
  `,
})
export class App {}
