'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRef, useState } from 'react'
import { salir } from '../api'
import { Icono, type NombreIcono } from '../Icono'
import { abrirBuscador } from './Abre'
import { useVivo } from './Vivo'
import { pub } from '@/tienda/ruta'

export interface Lugar {
  a: string
  texto: string
  icono: NombreIcono
  cuenta?: number
}

function Enlace({ l, chico }: { l: Lugar; chico?: boolean }) {
  const ruta = usePathname().replace(/\/$/, '')
  const aqui = l.a === '/panel' ? ruta.endsWith('/panel') : ruta.includes(l.a)
  const dentro = (
    <>
      <Icono n={l.icono} />
      <span>{l.texto}</span>
      {!!l.cuenta && (
        <b className="cuenta">
          {l.cuenta > 999 ? '999+' : l.cuenta}
          <span className="oculto"> por atender</span>
        </b>
      )}
    </>
  )
  const clase = chico ? 'tab' : 'lugar'
  // Lo que todavía abre /admin es otra aplicación: carga la página completa.
  return l.a.startsWith('/panel') ? (
    <Link href={l.a} className={clase} aria-current={aqui ? 'page' : undefined}>
      {dentro}
    </Link>
  ) : (
    <a href={pub(l.a)} className={clase}>
      {dentro}
    </a>
  )
}

export function BotonTema() {
  const [oscuro, setOscuro] = useState<boolean | null>(null)
  const poner = () => {
    const raiz = document.documentElement
    const o = !raiz.classList.contains('oscuro')
    const f = () => raiz.classList.toggle('oscuro', o)
    try {
      localStorage.setItem('sumar-tema', o ? 'oscuro' : 'claro')
    } catch {}
    if (document.startViewTransition) document.startViewTransition(f)
    else f()
    setOscuro(o)
  }
  return (
    <button type="button" className="lugar tema" onClick={poner}>
      <span className="solo-claro">
        <Icono n="luna" />
      </span>
      <span className="solo-oscuro">
        <Icono n="sol" />
      </span>
      <span>
        <span className="solo-claro">Tema oscuro</span>
        <span className="solo-oscuro">Tema claro</span>
      </span>
      <span className="oculto" role="status">
        {oscuro === null ? '' : oscuro ? 'Tema oscuro puesto' : 'Tema claro puesto'}
      </span>
    </button>
  )
}

function Salir() {
  const { avisar } = useVivo()
  return (
    <button
      type="button"
      className="lugar"
      onClick={() =>
        salir()
          .catch((e) => {
            // Sin sesión también es haber salido.
            if (e.estado === 0) throw e
          })
          .then(() => location.assign(pub('/panel/entrar')))
          .catch(() => avisar('No se pudo salir: no hay conexión.', true))
      }
    >
      <Icono n="salir" /> <span>Salir</span>
    </button>
  )
}

export function Navega({ principales, otros, nombre, rol, avanzado }: { principales: Lugar[]; otros: Lugar[]; nombre: string; rol: string; avanzado: boolean }) {
  const hoja = useRef<HTMLDialogElement>(null)
  const fin = (
    <>
      <BotonTema />
      <a className="lugar" href={pub('/')}>
        <Icono n="tienda" /> <span>Ver la tienda</span>
      </a>
      {avanzado && (
        <a className="lugar" href="/admin">
          <Icono n="ajustes" /> <span>Ajustes avanzados</span>
        </a>
      )}
      <Salir />
    </>
  )
  return (
    <>
      <nav className="lado" aria-label="Panel">
        <Link className="casa" href="/panel">
          <img src={pub('/img/marca/logo-96.webp')} alt="" width={44} height={44} />
          <span>Sumar Herbal</span>
        </Link>
        <button type="button" className="lugar abre-busca" aria-haspopup="dialog" aria-keyshortcuts="Control+K" onClick={abrirBuscador}>
          <Icono n="buscar" /> <span>Buscar</span> <kbd>Ctrl K</kbd>
        </button>
        <div className="lugares">
          {principales.map((l) => (
            <Enlace key={l.a} l={l} />
          ))}
          <hr />
          {otros.map((l) => (
            <Enlace key={l.a} l={l} />
          ))}
        </div>
        <div className="lugares abajo">
          <p className="quien">
            {nombre}
            <small>{rol}</small>
          </p>
          {fin}
        </div>
      </nav>
      <nav className="tabs" aria-label="Panel, abajo">
        {principales.map((l) => (
          <Enlace key={l.a} l={l} chico />
        ))}
        <button type="button" className="tab" aria-haspopup="dialog" onClick={abrirBuscador}>
          <Icono n="buscar" />
          <span>Buscar</span>
        </button>
        <button type="button" className="tab" aria-haspopup="dialog" onClick={() => hoja.current?.showModal()}>
          <Icono n="mas" />
          <span>Más</span>
        </button>
      </nav>
      <dialog ref={hoja} className="hoja" aria-label="Más secciones" onClick={(e) => e.target === hoja.current && hoja.current?.close()}>
        <div>
          <p className="quien">
            {nombre}
            <small>{rol}</small>
          </p>
          {otros.map((l) => (
            <Enlace key={l.a} l={l} />
          ))}
          <hr />
          {fin}
          <button type="button" className="b linea" onClick={() => hoja.current?.close()}>
            Cerrar
          </button>
        </div>
      </dialog>
    </>
  )
}
