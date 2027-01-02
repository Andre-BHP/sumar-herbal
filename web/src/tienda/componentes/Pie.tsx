import Enlace from './Enlace'
import { CORREO, INSTAGRAM, LEYENDA, WHATSAPP } from '../datos'
import { Temas } from './Tema'
import { DEMO, PAGOS } from '../ruta'

/** Pie: los datos del negocio, el tema y las leyendas. */
export function Pie() {
  return (
    <footer className="pie-pagina" id="contacto">
      <div className="datos">
        <div>
          <h2>Escríbenos</h2>
          <a className="boton wa" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener">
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
              <Enlace href="/nosotros#donde">Puntos de venta y bazares</Enlace>
            </li>
            <li>Envíos a todo México</li>
            <li>
              <Enlace href="/nosotros">Quiénes somos</Enlace>
            </li>
          </ul>
        </div>
        <div>
          <h2>Compra</h2>
          <ul>
            <li>
              <Enlace href="/catalogo">Todos los productos</Enlace>
            </li>
            <li>
              <Enlace href="/rastrear">Rastrear pedido</Enlace>
            </li>
            <li>
              <Enlace href="/cuenta">Mi cuenta</Enlace>
            </li>
            <li>
              <Enlace href="/legal/envios">Envíos y devoluciones</Enlace>
            </li>
            <li>
              <Enlace href="/legal/privacidad">Aviso de privacidad</Enlace>
            </li>
            <li>
              <Enlace href="/legal/terminos">Términos y condiciones</Enlace>
            </li>
          </ul>
        </div>
      </div>
      <Temas />
      <p className="leyenda">
        {LEYENDA} Las plantas impresas son escenografía; no son la lista de ingredientes.
        Precios en pesos mexicanos con IVA incluido. {PAGOS}
      </p>
      <p className="leyenda pie-final">
        &copy; {new Date().getFullYear()} Sumar Herbal, Zapopan, Jalisco.
        {DEMO && (
          <>
            {' '}
            <Enlace href="/panel">Panel de la tienda</Enlace>
          </>
        )}
      </p>
    </footer>
  )
}
