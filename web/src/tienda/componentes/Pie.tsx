import Link from 'next/link'
import { CORREO, INSTAGRAM, LEYENDA, WHATSAPP } from '../datos'
import { Temas } from './Tema'
import { DEMO } from '../ruta'

/** Pie de la muestra D: franja de colores, follaje que se mece y los datos del negocio. */
export function Pie() {
  return (
    <footer className="pie-pagina" id="contacto">
      <div className="follaje" aria-hidden="true" />
      <p className="pie-nombre" aria-hidden="true">
        Sumar Herbal
      </p>
      <div className="datos">
        <div>
          <h2>Escríbenos</h2>
          <a className="boton" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener">
            <svg className="i" aria-hidden="true">
              <use href="#i-wa" />
            </svg>
            WhatsApp 33 1616 0675
          </a>
          <ul>
            <li>
              <a href={`mailto:${CORREO}`}>{CORREO}</a>
            </li>
            <li>
              <a href={INSTAGRAM} target="_blank" rel="noopener">
                Instagram @sumar.herbal
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h2>Visítanos</h2>
          <ul>
            <li>Zapopan, Jalisco</li>
            <li>
              <Link href="/nosotros#donde">Puntos de venta y bazares</Link>
            </li>
            <li>Envíos a todo México</li>
            <li>
              <Link href="/nosotros">Quiénes somos</Link>
            </li>
          </ul>
        </div>
        <div>
          <h2>Compra</h2>
          <ul>
            <li>
              <Link href="/catalogo">Todos los productos</Link>
            </li>
            <li>
              <Link href="/rastrear">Rastrear pedido</Link>
            </li>
            <li>
              <Link href="/cuenta">Mi cuenta</Link>
            </li>
            {DEMO && (
              <li>
                <Link href="/panel">Panel de la tienda</Link>
              </li>
            )}
            <li>
              <Link href="/legal/envios">Envíos y devoluciones</Link>
            </li>
            <li>
              <Link href="/legal/privacidad">Aviso de privacidad</Link>
            </li>
            <li>
              <Link href="/legal/terminos">Términos y condiciones</Link>
            </li>
          </ul>
        </div>
      </div>
      <Temas />
      <p className="leyenda">
        {LEYENDA} Las plantas de los patios son escenografía; no son la lista de ingredientes.
        Precios en pesos mexicanos con IVA incluido. Pagos con PayPal, tarjeta, Google Pay y Apple
        Pay.
      </p>
      <p className="leyenda pie-final">
        &copy; {new Date().getFullYear()} Sumar Herbal, Zapopan, Jalisco.
      </p>
    </footer>
  )
}
