import Link from 'next/link'
import { CORREO, INSTAGRAM, LEYENDA, WHATSAPP } from '../datos'
import { Lamina } from './Lamina'
import s from './Pie.module.css'

/** Pie que demuestra que el negocio es real (dis-052). */
export function Pie() {
  return (
    <footer className={s.pie}>
      <Lamina tipo="espiga" className={s.orn} />
      <div className={`contenedor ${s.rejilla}`}>
        <div>
          <p className={s.nombre}>
            Sumar <em>Herbal</em>
          </p>
          <p>Productos naturistas hechos en Zapopan, Jalisco. Microdosis, tinturas, CBD, aromaterapia y cuidado personal.</p>
          <p className={s.leyenda}>{LEYENDA}</p>
        </div>
        <div>
          <h2>Visítanos</h2>
          <p>Zapopan, Jalisco</p>
          <p>
            <Link href="/nosotros#donde">Puntos de venta y bazares</Link>
          </p>
          <p>Envíos a todo México</p>
        </div>
        <div>
          <h2>Información</h2>
          <ul>
            <li><Link href="/catalogo">Catálogo</Link></li>
            <li><Link href="/rastrear">Rastrear pedido</Link></li>
            <li><Link href="/legal/envios">Envíos y devoluciones</Link></li>
            <li><Link href="/legal/privacidad">Aviso de privacidad</Link></li>
            <li><Link href="/legal/terminos">Términos y condiciones</Link></li>
          </ul>
        </div>
        <div>
          <h2>Contacto</h2>
          <ul>
            <li><a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener">WhatsApp 33 1616 0675</a></li>
            <li><a href={`mailto:${CORREO}`}>{CORREO}</a></li>
            <li><a href={INSTAGRAM} target="_blank" rel="noopener">Instagram @sumar.herbal</a></li>
          </ul>
          <p className={s.pagos}>Pagos seguros con PayPal, tarjeta, Google Pay y Apple Pay</p>
        </div>
      </div>
      <div className={`contenedor ${s.final}`}>
        <p>&copy; {new Date().getFullYear()} Sumar Herbal. Precios en pesos mexicanos con IVA incluido.</p>
      </div>
    </footer>
  )
}
