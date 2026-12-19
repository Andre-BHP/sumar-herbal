'use client'
/** Barra de la muestra D: tres piezas de vidrio (marca, patios y bolsa) más el gotero del tema. */
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LINEAS_PATIO, vars } from '@/patio/vestir'
import { useCarrito } from '../carrito'
import { BotonTema, useTema } from './Tema'
import { pub } from '../ruta'

const MENU: [string, string][] = [
  ['/catalogo', 'Todos los productos'],
  ['/rastrear', 'Rastrear pedido'],
  ['/cuenta', 'Mi cuenta'],
  ['/nosotros', 'Quiénes somos'],
]

export function Encabezado() {
  const tema = useTema()
  const carrito = useCarrito()
  const ruta = usePathname()
  const n = carrito.piezas
  return (
    <header className="barra">
      <Link className="marca" href="/" prefetch={false} aria-label="Sumar Herbal, ir al inicio">
        <img src={pub('/img/patio/logo-96.webp')} alt="" width={40} height={40} fetchPriority="low" />
        <span>Sumar Herbal</span>
      </Link>
      <nav className="ruta" aria-label="Patios">
        {LINEAS_PATIO.map((l) => (
          <Link key={l.id} href={`/#${l.id}`} prefetch={false} style={vars(l.paleta)} data-patio={l.id}>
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
      <button
        type="button"
        className="tema-boton menu-boton"
        popoverTarget="menu-tienda"
        aria-label="Más: productos, rastrear y mi cuenta"
      >
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h10" />
        </svg>
      </button>
      <nav id="menu-tienda" className="menu-tienda" popover="auto" aria-label="Tienda">
        {MENU.map(([href, texto]) => (
          <Link
            key={href}
            href={href}
            aria-current={ruta.startsWith(href) ? 'page' : undefined}
            onClick={(e) => (e.currentTarget.parentElement as HTMLElement | null)?.hidePopover?.()}
          >
            {texto}
          </Link>
        ))}
        <button type="button" className="menu-tema" onClick={(e) => tema.alternar(e.currentTarget)}>
          <svg className="i" aria-hidden="true">
            <use href="#i-gotero" />
          </svg>
          {tema.oscuro ? 'Tema claro' : 'Tema oscuro'}
        </button>
      </nav>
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
