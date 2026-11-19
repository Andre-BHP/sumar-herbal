import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Seo } from '../nucleo/seo';
import { CORREO, LEYENDA } from '../nucleo/modelos';

interface Documento {
  titulo: string;
  palabra: string;
  descripcion: string;
  secciones: { t: string; p: string[] }[];
}

const ACTUALIZADO = '18 de noviembre de 2026';

const DOCS: Record<string, Documento> = {
  privacidad: {
    titulo: 'Aviso de',
    palabra: 'privacidad',
    descripcion: 'Cómo Sumar Herbal trata tus datos personales.',
    secciones: [
      { t: 'Responsable', p: [`Sumar Herbal, con domicilio en Zapopan, Jalisco, es responsable del tratamiento de tus datos personales. Contacto: ${CORREO}.`] },
      { t: 'Datos que recabamos', p: ['Nombre, correo electrónico, teléfono y dirección de envío. Si creas una cuenta, también una contraseña que guardamos cifrada. No recabamos datos sensibles.', 'Los datos de pago (tarjeta o cuenta de PayPal) los recibe directamente PayPal o Stripe; nosotros no los vemos ni los guardamos.'] },
      { t: 'Para qué los usamos', p: ['Finalidades necesarias: procesar y enviar tu pedido, avisarte de su estado, atender dudas, aclaraciones y devoluciones, y cumplir obligaciones fiscales.', 'No usamos tus datos para publicidad ni los vendemos.'] },
      { t: 'Con quién los compartimos', p: ['Con la paquetería que entrega tu pedido (nombre, teléfono y dirección), con PayPal o Stripe para cobrar, y con autoridades cuando la ley lo exija.'] },
      { t: 'Tus derechos', p: [`Puedes acceder, rectificar, cancelar u oponerte al uso de tus datos (derechos ARCO), o revocar tu consentimiento, escribiendo a ${CORREO} con tu nombre, el derecho que quieres ejercer y una identificación. Respondemos en un máximo de 20 días hábiles.`] },
      { t: 'Cookies y estadísticas', p: ['El sitio no usa cookies de rastreo. Guardamos tu bolsa y tu sesión en tu propio navegador. Las estadísticas de visitas, si se activan, son anónimas y sin cookies.'] },
      { t: 'Cambios', p: [`Publicaremos cualquier cambio en esta página. Última actualización: ${ACTUALIZADO}.`] },
    ],
  },
  terminos: {
    titulo: 'Términos y',
    palabra: 'condiciones',
    descripcion: 'Condiciones de compra en la tienda en línea de Sumar Herbal.',
    secciones: [
      { t: 'Productos', p: ['Vendemos productos naturistas, suplementos alimenticios herbales, extractos de CBD, aromaterapia y cuidado personal. Las descripciones son de apoyo al bienestar y no sustituyen la consulta médica.', LEYENDA] },
      { t: 'Precios y pago', p: ['Los precios están en pesos mexicanos e incluyen IVA. El total, con envío, lo calcula nuestro sistema al momento de pagar. Aceptamos PayPal, tarjeta y Google Pay.', 'Al crear tu pedido apartamos los productos por 15 minutos. Si el pago no se completa en ese tiempo, el apartado se libera.'] },
      { t: 'Confirmación', p: ['El pedido se confirma cuando el proveedor de pago aprueba el cobro. Te enviamos un correo con tu folio para rastrearlo.'] },
      { t: 'Uso responsable', p: ['Si estás embarazada, en lactancia, tomas medicamentos o tienes alguna condición de salud, consulta a tu médico antes de usar cualquier producto. Los productos con CBD son solo para personas mayores de 18 años.'] },
      { t: 'Contacto', p: [`Para cualquier duda escríbenos a ${CORREO} o por WhatsApp al 33 1616 0675. Última actualización: ${ACTUALIZADO}.`] },
    ],
  },
  envios: {
    titulo: 'Envíos y',
    palabra: 'devoluciones',
    descripcion: 'Costos y tiempos de envío, cambios y devoluciones de Sumar Herbal.',
    secciones: [
      { t: 'Envíos', p: ['Enviamos a todo México por paquetería. El costo aparece en tu bolsa antes de pagar. Preparamos tu pedido en 1 a 2 días hábiles después de confirmar el pago; la entrega tarda de 2 a 5 días hábiles según tu ciudad.', 'Cuando sale tu pedido te mandamos por correo la paquetería y el número de guía.'] },
      { t: 'Devoluciones', p: ['Por ser productos de consumo personal, solo aceptamos devoluciones si el producto llegó dañado, incompleto o equivocado. Avísanos dentro de los 5 días siguientes a la entrega con una foto del paquete y del producto.', 'Te enviamos el producto correcto o te reembolsamos por el mismo medio de pago.'] },
      { t: 'Cancelaciones', p: [`Puedes cancelar sin costo antes de que tu pedido salga a paquetería escribiendo a ${CORREO} o por WhatsApp con tu folio.`] },
    ],
  },
};

@Component({
  selector: 'app-legal',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (doc(); as d) {
      <article class="contenedor texto">
        <p class="antetitulo">Información legal</p>
        <h1>{{ d.titulo }} <em>{{ d.palabra }}</em></h1>
        @for (s of d.secciones; track s.t) {
          <section>
            <h2>{{ s.t }}</h2>
            @for (p of s.p; track $index) { <p>{{ p }}</p> }
          </section>
        }
        <nav class="otros" aria-label="Otros documentos">
          <a routerLink="/legal/privacidad">Aviso de privacidad</a>
          <a routerLink="/legal/terminos">Términos y condiciones</a>
          <a routerLink="/legal/envios">Envíos y devoluciones</a>
        </nav>
      </article>
    }
  `,
  styles: `
    .texto { max-width: 760px; padding-block: var(--s-12); display: grid; gap: var(--s-6); }
    h1 { font-size: var(--t-2xl); }
    h2 { font-size: var(--t-lg); font-family: var(--f-texto); font-weight: 700; margin-bottom: var(--s-2); }
    section p { color: var(--muted); max-width: 64ch; margin-bottom: var(--s-3); }
    .otros { display: flex; flex-wrap: wrap; gap: var(--s-6); padding-top: var(--s-6); border-top: 1px solid var(--linea); font-size: var(--t-sm); }
  `,
})
export class Legal {
  readonly doc_ = input<string>('privacidad', { alias: 'doc' });
  readonly doc = computed(() => DOCS[this.doc_()] ?? DOCS['privacidad']);
  private seo = inject(Seo);

  constructor() {
    effect(() => {
      const d = this.doc();
      this.seo.poner({ titulo: `${d.titulo} ${d.palabra}`, descripcion: d.descripcion, ruta: `/legal/${this.doc_()}` });
    });
  }
}

export const DOCUMENTOS_LEGALES = Object.keys(DOCS);
