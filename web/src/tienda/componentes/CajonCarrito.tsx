'use client'
/** Cajón de la bolsa, cerrado por defecto. React Aria resuelve foco atrapado, Esc y lector de pantalla. */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components'
import { useCarrito } from '../carrito'
import { pesos, whatsapp } from '../datos'
import s from './CajonCarrito.module.css'

export function CajonCarrito() {
  const c = useCarrito()
  const router = useRouter()
  const cerrar = () => c.abrir(false)
  return (
    <ModalOverlay isOpen={c.abierto} onOpenChange={c.abrir} isDismissable className={s.fondo}>
      <Modal className={s.cajon}>
        <Dialog className={s.interior} aria-labelledby="titulo-bolsa">
          <div className={s.cabeza}>
            <Heading slot="title" id="titulo-bolsa" className={s.titulo}>
              Tu <em>bolsa</em>
            </Heading>
            <button type="button" className={s.cerrar} onClick={cerrar} aria-label="Cerrar bolsa">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          {c.lineas.length ? (
            <>
              <ul className={s.lineas}>
                {c.lineas.map((l) => (
                  <li key={l.productoId}>
                    <Link className={s.mini} href={`/producto/${l.slug}`} onClick={cerrar} tabIndex={-1}>
                      {l.foto ? <img src={l.foto} alt="" width={72} height={90} /> : null}
                    </Link>
                    <div className={s.datos}>
                      <Link href={`/producto/${l.slug}`} onClick={cerrar} className={s.nombre}>
                        {l.nombre}
                      </Link>
                      <span className="precio">{pesos(l.precioCentavos * l.cantidad)}</span>
                      <div className={s.cantidad} role="group" aria-label={`Cantidad de ${l.nombre}`}>
                        <button type="button" onClick={() => c.cambiar(l.productoId, l.cantidad - 1)} aria-label={l.cantidad === 1 ? `Quitar ${l.nombre}` : 'Quitar uno'}>
                          −
                        </button>
                        <span aria-live="polite">{l.cantidad}</span>
                        <button type="button" onClick={() => c.cambiar(l.productoId, l.cantidad + 1)} disabled={l.cantidad >= l.stock} aria-label="Agregar uno">
                          +
                        </button>
                      </div>
                    </div>
                    <button type="button" className={`boton-texto ${s.quitar}`} onClick={() => c.quitar(l.productoId)}>
                      Quitar
                    </button>
                  </li>
                ))}
              </ul>
              <div className={s.resumen}>
                <div className={s.total}>
                  <span>Subtotal</span>
                  <span className="precio">{pesos(c.subtotal)}</span>
                </div>
                <p className={s.nota}>El envío y el total final se calculan en el siguiente paso.</p>
                <button
                  type="button"
                  className="boton boton-primario"
                  onClick={() => {
                    cerrar()
                    router.push('/checkout')
                  }}
                >
                  Continuar al pago
                </button>
                <a className={s.whats} href={whatsapp(`Hola, quiero pedir: ${c.lineas.map((l) => `${l.cantidad} ${l.nombre}`).join(', ')}.`)} target="_blank" rel="noopener">
                  Prefiero pedir por WhatsApp
                </a>
              </div>
            </>
          ) : (
            <div className={s.vacia}>
              <p>Tu bolsa está vacía.</p>
              <Link href="/catalogo" className="boton boton-primario" onClick={cerrar}>
                Ver catálogo
              </Link>
            </div>
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
