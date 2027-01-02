'use client'
/** Barra de la tienda: marca, enlaces, tema y bolsa. En celular los enlaces van en el menú. */
import Link from 'next/link'
import Enlace from './Enlace'
import { usePathname } from 'next/navigation'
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
      <div className="enlaces">
        <Link href="/catalogo" aria-current={ruta.startsWith('/catalogo') ? 'page' : undefined}>
          Productos
        </Link>
        <Enlace href="/rastrear" aria-current={ruta.startsWith('/rastrear') ? 'page' : undefined}>
          Rastrear
        </Enlace>
        <Enlace href="/cuenta" aria-current={ruta.startsWith('/cuenta') ? 'page' : undefined}>
          Mi cuenta
        </Enlace>
      </div>
      <button
        type="button"
        className="menu-boton"
        popoverTarget="menu-tienda"
      >
        Menú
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
        className="abre"
        data-bolsa
        onClick={() => carrito.abrir(true)}
        aria-label={`Abrir bolsa, ${n} ${n === 1 ? 'producto' : 'productos'}`}
      >
        Bolsa <span>{n}</span>
      </button>
    </header>
  )
}
