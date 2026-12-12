'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useCarrito } from '../carrito'
import s from './Encabezado.module.css'

const ENLACES = [
  { href: '/catalogo', texto: 'Catálogo' },
  { href: '/nosotros', texto: 'Nosotros' },
  { href: '/rastrear', texto: 'Rastrear pedido' },
  { href: '/cuenta', texto: 'Mi cuenta' },
]

export function Encabezado() {
  const carrito = useCarrito()
  const ruta = usePathname()
  const [menu, setMenu] = useState(false)
  useEffect(() => setMenu(false), [ruta])
  return (
    <header className={s.barra}>
      <div className={`contenedor ${s.fila}`}>
        <Link href="/" className={s.marca} aria-label="Sumar Herbal, inicio">
          <img src="/img/marca/logo-96.webp" alt="" width={40} height={40} />
          <span>
            Sumar <em>Herbal</em>
          </span>
        </Link>
        <nav className={`${s.nav} ${menu ? s.abierta : ''}`} id="menu-principal" aria-label="Principal">
          {ENLACES.map((e) => (
            <Link key={e.href} href={e.href} className={ruta.startsWith(e.href) ? s.activo : undefined} aria-current={ruta.startsWith(e.href) ? 'page' : undefined}>
              {e.texto}
            </Link>
          ))}
        </nav>
        <div className={s.acciones}>
          <button type="button" className={s.icono} data-bolsa onClick={() => carrito.abrir(true)} aria-label={`Abrir bolsa, ${carrito.piezas} productos`}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" />
              <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
            </svg>
            <span className={`${s.cuenta} ${carrito.piezas ? '' : s.vacia}`}>{carrito.piezas}</span>
          </button>
          <button type="button" className={`${s.icono} ${s.hamburguesa}`} onClick={() => setMenu(!menu)} aria-expanded={menu} aria-controls="menu-principal">
            <span className="solo-lectores">Menú</span>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              {menu ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </div>
    </header>
  )
}
