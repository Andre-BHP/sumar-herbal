'use client'
/** Quién entra al panel y qué puede hacer. Quitar a alguien no borra su cuenta ni lo que hizo. */
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ETIQUETA_ROL, type Rol } from '@/payload/permisos'
import { pedir, type Fallo } from '../api'
import { Icono } from '../Icono'
import { Hace } from '../piezas'
import type { Integrante } from '../tipos'
import { Dialogo } from './Dialogo'
import { useVivo } from './Vivo'

const PUEDE: [Rol, string][] = [
  ['almacen', 'Prepara y envía pedidos, cambia productos, fotos y existencias.'],
  ['ventas', 'Atiende pedidos, cancela y reembolsa, ve clientes y hace cupones.'],
  ['admin', 'Todo, también tarifas de envío, equipo y bitácora.'],
]

export function Equipo({ l, yo, ahora }: { l: Integrante[]; yo: number; ahora: string }) {
  const [abre, setAbre] = useState<Integrante | 'nuevo' | null>(null)
  return (
    <>
      <header className="cabeza con-accion">
        <h1>Equipo</h1>
        <button type="button" className="b principal" onClick={() => setAbre('nuevo')}>
          <Icono n="agrega" /> Agregar persona
        </button>
      </header>
      <ul className="gente">
        {l.map((u) => (
          <li key={u.id}>
            <span className="inicial" aria-hidden="true">
              {(u.nombre || u.email)[0].toUpperCase()}
            </span>
            <div className="dos">
              <h2>
                {u.nombre || u.email}
                {u.id === yo && <small> (tú)</small>}
              </h2>
              <span>{u.email}</span>
            </div>
            <div className="dos">
              <b>{ETIQUETA_ROL[u.rol]}</b>
              <span>{u.pausada ? 'Acceso en pausa por varios intentos' : u.ultima ? <>Trabajó <Hace iso={u.ultima} ahora={ahora} /></> : 'Todavía no entra'}</span>
            </div>
            <button type="button" className="b linea" onClick={() => setAbre(u)}>
              Cambiar<span className="oculto"> a {u.nombre || u.email}</span>
            </button>
          </li>
        ))}
      </ul>
      {abre && <Persona u={abre === 'nuevo' ? null : abre} yo={yo} alCerrar={() => setAbre(null)} />}
    </>
  )
}

function Persona({ u, yo, alCerrar }: { u: Integrante | null; yo: number; alCerrar: () => void }) {
  const router = useRouter()
  const { avisar, hacer } = useVivo()
  const [v, setV] = useState({ nombre: u?.nombre ?? '', email: '', clave: '', rol: (u?.rol ?? 'almacen') as Rol })
  const [quita, setQuita] = useState(false)
  const [va, setVa] = useState(false)
  const [mal, setMal] = useState('')
  const falta = v.nombre.trim().length < 2 ? 'Falta el nombre' : u ? '' : !/^\S+@\S+\.\S+$/.test(v.email) ? 'Falta el correo' : v.clave.length < 8 ? 'La contraseña lleva 8 letras o más' : ''
  const mandar = async (rol: Rol) => {
    if (va || falta) return
    setVa(true)
    setMal('')
    try {
      await hacer(() => pedir('/api/panel/equipo', u ? { id: u.id, nombre: v.nombre, rol } : { id: null, nombre: v.nombre, rol, email: v.email.trim(), clave: v.clave }))
      avisar(rol === 'cliente' ? `${v.nombre} ya no entra al panel` : u ? `${v.nombre} quedó guardado` : `${v.nombre} ya puede entrar al panel`)
      router.refresh()
      alCerrar()
    } catch (e) {
      setMal((e as Fallo).message)
      setQuita(false)
      setVa(false)
    }
  }
  if (quita)
    return (
      <Dialogo titulo={`¿Quitar a ${v.nombre} del equipo?`} alCerrar={() => !va && setQuita(false)}>
        <p>Deja de entrar al panel. Su cuenta de cliente y lo que hizo en la bitácora se quedan.</p>
        <div className="botones">
          <button type="button" className="b peligro solido" aria-busy={va} onClick={() => void mandar('cliente')}>
            Quitar del equipo
          </button>
          <button type="button" className="b linea" onClick={() => setQuita(false)}>
            No, dejarlo
          </button>
        </div>
      </Dialogo>
    )
  return (
    <Dialogo titulo={u ? u.nombre || u.email : 'Agregar persona'} alCerrar={() => !va && alCerrar()}>
      <form
        className="forma-dialogo"
        noValidate
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault()
          void mandar(v.rol)
        }}
      >
        <label className="campo">
          <span>Nombre</span>
          <input value={v.nombre} maxLength={120} autoComplete="off" onChange={(e) => setV({ ...v, nombre: e.target.value })} />
        </label>
        {!u && (
          <>
            <label className="campo">
              <span>Correo con el que va a entrar</span>
              <input type="email" value={v.email} maxLength={200} autoComplete="off" autoCapitalize="none" onChange={(e) => setV({ ...v, email: e.target.value })} />
            </label>
            <label className="campo">
              <span>Contraseña para empezar</span>
              <input type="text" value={v.clave} maxLength={200} autoComplete="new-password" autoCapitalize="none" spellCheck={false} onChange={(e) => setV({ ...v, clave: e.target.value })} />
              <small className="nota">Pásasela en persona. La cambia desde su cuenta en la tienda.</small>
            </label>
          </>
        )}
        <fieldset className="opciones altas" disabled={u?.id === yo}>
          <legend>Qué hace</legend>
          {PUEDE.map(([r, t]) => (
            <label key={r}>
              <input type="radio" name="rol" checked={v.rol === r} onChange={() => setV({ ...v, rol: r })} />
              <span>
                <b>{ETIQUETA_ROL[r]}</b>
                <small>{t}</small>
              </span>
            </label>
          ))}
        </fieldset>
        {u?.id === yo && <p className="nota">Tu propio rol lo cambia otra persona de administración.</p>}
        <p className="error" role="alert">
          {mal}
        </p>
        <div className="botones">
          <button type="submit" className="b principal" data-falta={!!falta || undefined} aria-busy={va}>
            {falta || (u ? 'Guardar' : 'Agregar al equipo')}
          </button>
          <button type="button" className="b linea" onClick={alCerrar}>
            Cancelar
          </button>
          {u && u.id !== yo && (
            <button type="button" className="b texto peligro" onClick={() => setQuita(true)}>
              Quitar del equipo
            </button>
          )}
        </div>
      </form>
    </Dialogo>
  )
}

export const Anuncia = () => null
