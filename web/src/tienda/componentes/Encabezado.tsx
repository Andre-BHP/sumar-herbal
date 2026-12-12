'use client'
/** Barra de la muestra D: tres piezas de vidrio (marca, patios y bolsa) más el gotero del tema. */
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LINEAS_PATIO, vars } from '@/patio/vestir'
import { useCarrito } from '../carrito'
import { BotonTema } from './Tema'

export function Encabezado() {
  const carrito = useCarrito()
  const ruta = usePathname()
  const n = carrito.piezas
  return (
    <header className="barra">
      <Link className="marca" href="/" aria-label="Sumar Herbal, ir al inicio">
        <img src="/img/patio/logo.webp" alt="" width={40} height={40} />
        <span>Sumar Herbal</span>
      </Link>
      <nav className="ruta" aria-label="Patios">
        {LINEAS_PATIO.map((l) => (
          <Link key={l.id} href={`/#${l.id}`} style={vars(l.paleta)} data-patio={l.id}>
            <span>{l.corto ?? l.nombre}</span>
          </Link>
        ))}
      </nav>
      <div className="enlaces">
        <Link href="/catalogo" aria-current={ruta.startsWith('/catalogo') ? 'page' : undefined}>
          <svg className="i" aria-hidden="true">
            <use href="#i-busca" />
          </svg>
          Productos
        </Link>
        <Link href="/rastrear" aria-current={ruta.startsWith('/rastrear') ? 'page' : undefined}>
          Rastrear
        </Link>
        <Link href="/cuenta" aria-current={ruta.startsWith('/cuenta') ? 'page' : undefined}>
          Mi cuenta
        </Link>
      </div>
      <BotonTema />
      <button
        type="button"
        className="boton abre"
        data-bolsa
        onClick={() => carrito.abrir(true)}
        aria-label={`Abrir bolsa, ${n} ${n === 1 ? 'producto' : 'productos'}`}
      >
        <svg className="i" aria-hidden="true">
          <use href="#i-bolsa" />
        </svg>
        <span>Bolsa</span> <b>{n}</b>
      </button>
    </header>
  )
}
