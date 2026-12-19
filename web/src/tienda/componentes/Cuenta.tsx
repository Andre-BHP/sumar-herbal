'use client'
/** Cuenta con la autenticación de Payload (cookie HTTP-only). La administración vive en /admin. */
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components'
import type { VistaPedido } from '@/servicios/vistas'
import { api, ErrorApi, recordarPedido } from '../api'
import { ESTADOS, fecha, pesos } from '../datos'
import s from './Cuenta.module.css'
import { rutaPedido } from '../ruta'

type Direccion = { alias?: string | null; predeterminada?: boolean | null; calle: string; colonia: string; ciudad: string; estado: string; cp: string; referencias?: string | null }
type Usuario = { id: number; nombre: string; email: string; rol: string; direcciones?: Direccion[] | null } | null
const limpia = ({ alias, predeterminada, calle, colonia, ciudad, estado, cp, referencias }: Direccion): Direccion => ({ alias, predeterminada, calle, colonia, ciudad, estado, cp, referencias })

export function Cuenta() {
  const router = useRouter()
  const params = useSearchParams()
  const [usuario, setUsuario] = useState<Usuario | undefined>(undefined)
  const [modo, setModo] = useState<'entrar' | 'registro'>('entrar')
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [pedidos, setPedidos] = useState<VistaPedido[] | null>(null)

  const cargar = async () => {
    const { user } = await api.yo().catch(() => ({ user: null }))
    setUsuario(user)
    if (user) api.misPedidos().then(setPedidos, () => setPedidos([]))
  }
  useEffect(() => {
    cargar()
  }, [])

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email) || !password || (modo === 'registro' && (nombre.trim().length < 2 || password.length < 8))) {
      return setError(modo === 'registro' ? 'Escribe tu nombre, un correo válido y una contraseña de 8 caracteres o más.' : 'Escribe tu correo y tu contraseña.')
    }
    setEnviando(true)
    setError(null)
    try {
      if (modo === 'registro') await api.registrar(nombre.trim(), email, password)
      const r = await api.entrar(email, password)
      setPassword('')
      const volver = params.get('volver')
      if (volver?.startsWith('/') && !volver.startsWith('//')) return router.push(volver)
      if (r.user.rol !== 'cliente') return router.push('/admin')
      await cargar()
    } catch (err) {
      const m = err instanceof ErrorApi ? err.message : 'Algo salió mal.'
      setError(/locked|bloque/i.test(m) ? 'Demasiados intentos. Intenta de nuevo en 15 minutos.' : /incorrect|invalid/i.test(m) ? 'Correo o contraseña incorrectos.' : m)
    } finally {
      setEnviando(false)
    }
  }

  const cambiarDirecciones = async (lista: Direccion[]) => {
    if (!usuario) return
    setError(null)
    try {
      await api.guardarDirecciones(usuario.id, lista.map(limpia))
      setUsuario({ ...usuario, direcciones: lista })
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No se pudo guardar. Intenta de nuevo.')
    }
  }

  if (usuario === undefined) return <div className={`contenedor ${s.caja}`}><div className="esqueleto" style={{ height: 160 }} /></div>

  if (usuario) {
    return (
      <div className={`contenedor ${s.caja}`}>
        <p className="antetitulo">Mi cuenta</p>
        <h1>Hola, <em>{usuario.nombre.split(' ')[0]}</em></h1>
        <div className={s.acciones}>
          {usuario.rol !== 'cliente' && <a href="/admin" className="boton boton-primario">Ir al panel</a>}
          <button type="button" className="boton boton-secundario" onClick={async () => { await api.salir().catch(() => {}); setUsuario(null); setPedidos(null) }}>Cerrar sesión</button>
        </div>
        <section aria-labelledby="t-pedidos">
          <h2 id="t-pedidos">Mis pedidos</h2>
          {pedidos === null ? (
            <div className="esqueleto" style={{ height: 120 }} />
          ) : pedidos.length ? (
            <ul className={s.pedidos}>
              {pedidos.map((p) => (
                <li key={p.folio}>
                  <Link href={rutaPedido(p.folio)} onClick={() => recordarPedido(p.folio, usuario.email)}>
                    <span className={s.mono}>{p.folio}</span>
                    <span className={s.estado}>{ESTADOS[p.estado]}</span>
                    <span className="precio">{pesos(p.totalCentavos)}</span>
                    <span className={s.fecha}>{fecha(p.creadoEn)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={s.sub}>Aún no tienes pedidos. <Link href="/catalogo">Ver catálogo</Link></p>
          )}
        </section>
        <section aria-labelledby="t-dir">
          <h2 id="t-dir">Mis direcciones</h2>
          {error && <p className="aviso-error" role="alert">{error}</p>}
          {usuario.direcciones?.length ? (
            <ul className={s.direcciones}>
              {usuario.direcciones.map((d, i) => (
                <li key={i}>
                  <p>
                    <strong>{d.alias || `Dirección ${i + 1}`}</strong>
                    {d.predeterminada ? <span className={s.principal}> Principal</span> : null}
                    <br />
                    {d.calle}, {d.colonia}, C.P. {d.cp}, {d.ciudad}, {d.estado}
                  </p>
                  <div className={s.accionesDir}>
                    {!d.predeterminada && (
                      <button type="button" className="boton-texto" onClick={() => cambiarDirecciones(usuario.direcciones!.map((x, j) => ({ ...x, predeterminada: j === i })))}>
                        Usar como principal
                      </button>
                    )}
                    <button type="button" className="boton-texto" onClick={() => cambiarDirecciones(usuario.direcciones!.filter((_, j) => j !== i))}>
                      Quitar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className={s.sub}>Guarda una dirección al pagar tu próxima compra y aparecerá aquí.</p>
          )}
        </section>
      </div>
    )
  }

  return (
    <div className={`contenedor ${s.caja}`}>
      <p className="antetitulo">Cuenta</p>
      <h1>{modo === 'entrar' ? 'Entra a tu' : 'Crea tu'} <em>cuenta</em></h1>
      <Tabs selectedKey={modo} onSelectionChange={(k) => { setModo(k as 'entrar' | 'registro'); setError(null) }}>
        <TabList aria-label="Entrar o crear cuenta" className={s.pestanas}>
          <Tab id="entrar" className={s.pestana}>Entrar</Tab>
          <Tab id="registro" className={s.pestana}>Crear cuenta</Tab>
        </TabList>
        <TabPanel id={modo}>
        <form className={s.form} onSubmit={enviar} noValidate>
          {modo === 'registro' && (
            <div className="campo"><label htmlFor="nombre">Nombre</label><input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" /></div>
          )}
          <div className="campo"><label htmlFor="email">Correo</label><input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
          <div className="campo">
            <label htmlFor="password">Contraseña</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} aria-describedby={modo === 'registro' ? 'ayuda-pass' : undefined} />
            {modo === 'registro' && <span id="ayuda-pass" className={s.ayuda}>Mínimo 8 caracteres.</span>}
          </div>
          {error && <p className="aviso-error" role="alert">{error}</p>}
          <button className="boton boton-primario" type="submit" disabled={enviando}>{modo === 'entrar' ? 'Entrar' : 'Crear cuenta'}</button>
          <p className={s.ayuda}>No necesitas cuenta para comprar. Con cuenta ves todos tus pedidos en un solo lugar.</p>
        </form>
        </TabPanel>
      </Tabs>
    </div>
  )
}
