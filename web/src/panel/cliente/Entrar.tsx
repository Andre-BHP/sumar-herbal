'use client'
import { useRef, useState } from 'react'
import { entrar, type Fallo } from '../api'
import { Icono } from '../Icono'

/** Correo y contraseña. Se usa en la pantalla de entrada y cuando la sesión se cierra a media tarea. */
export function Entrar({ ir, aviso = '', alEntrar }: { ir?: string; aviso?: string; alEntrar?: () => void }) {
  const [ve, setVe] = useState(false)
  const [error, setError] = useState(aviso)
  const [va, setVa] = useState(false)
  const clave = useRef<HTMLInputElement>(null)
  return (
    <form
      className="acceso"
      method="post"
      action="/api/panel/entrar"
      onSubmit={async (e) => {
        e.preventDefault()
        if (va) return
        const f = new FormData(e.currentTarget)
        setVa(true)
        setError('')
        try {
          await entrar(String(f.get('email')), String(f.get('clave')))
          if (alEntrar) alEntrar()
          else location.assign(ir ?? '/panel')
        } catch (x) {
          setError((x as Fallo).estado === 0 ? 'No hay conexión a internet. Revísala y vuelve a intentar.' : (x as Fallo).message)
          setVa(false)
          clave.current?.focus()
          clave.current?.select()
        }
      }}
    >
      {/* Si se toca «Entrar» antes de que cargue el resto, el formulario funciona solo y regresa aquí mismo. */}
      <input type="hidden" name="ir" value={ir ?? '/panel'} />
      <label className="campo">
        <span>Correo</span>
        <input name="email" type="email" autoComplete="username" inputMode="email" required autoFocus aria-describedby={error ? 'acceso-error' : undefined} />
      </label>
      <label className="campo">
        <span>Contraseña</span>
        <input ref={clave} name="clave" type={ve ? 'text' : 'password'} autoComplete="current-password" required aria-invalid={!!error} aria-describedby={error ? 'acceso-error' : undefined} />
      </label>
      <button type="button" className="b texto muestra" aria-pressed={ve} onClick={() => setVe(!ve)}>
        <Icono n={ve ? 'nover' : 'ver'} /> {ve ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      </button>
      <p id="acceso-error" className="error" role="alert">
        {error}
      </p>
      <button className="b principal" aria-busy={va}>
        {va ? 'Entrando' : 'Entrar'}
      </button>
    </form>
  )
}
