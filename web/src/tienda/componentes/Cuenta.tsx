'use client'
/** Cuenta con la autenticación de Payload (cookie HTTP-only). La administración vive en /admin. */
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components'
import type { VistaPedido } from '@/servicios/vistas'
import { api, ErrorApi, recordarPedido } from '../api'
import { useCarrito } from '../carrito'
import { ESTADOS, fecha, pesos } from '../datos'
import { HojaPedido, HojaVacia, slugDe } from '@/sol/HojaPedido'
import { Impresion } from '@/sol/Impresion'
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

  const { agregar, abrir } = useCarrito()
  const [otraVez, setOtraVez] = useState<{ folio: string; dice: string } | null>(null)

  /** Vuelve a poner en la bolsa lo de un pedido, con el precio y las existencias de hoy. */
  const repetir = async (p: VistaPedido) => {
    setOtraVez({ folio: p.folio, dice: '' })
    try {
      const hay = new Map((await api.productos(p.items.map((i) => i.productoId))).map((x) => [x.id, x]))
      const van = p.items.filter((i) => (hay.get(i.productoId)?.stock ?? 0) > 0), no = p.items.filter((i) => !van.includes(i))
      for (const i of van) agregar(hay.get(i.productoId)!, i.cantidad)
      setOtraVez(no.length ? { folio: p.folio, dice: `${van.length ? 'Lo demás ya está en tu bolsa. ' : ''}Por ahora no hay ${no.map((i) => i.nombre).join(', ')}.` } : null)
      if (van.length) abrir(true)
    } catch {
      setOtraVez({ folio: p.folio, dice: 'No se pudo agregar. Revisa tu conexión e intenta de nuevo.' })
    }
  }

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

  if (usuario === undefined) return <div className="cuenta"><HojaVacia /></div>

  if (usuario) {
    return (
      <div className="cuenta dentro">
        <h1 className="n">Hola, {usuario.nombre.split(' ')[0]}</h1>
        <div className="acciones">
          {usuario.rol !== 'cliente' && <a href="/admin" className="boton">Ir al panel</a>}
          <button type="button" className="boton boton-secundario" onClick={async () => { await api.salir().catch(() => {}); setUsuario(null); setPedidos(null) }}>Cerrar sesión</button>
        </div>
        <section aria-labelledby="t-pedidos">
          <h2 id="t-pedidos" className="n">Mis pedidos</h2>
          {pedidos === null ? (
            <HojaVacia />
          ) : pedidos.length ? (
            <ul className="pedidos">
              {pedidos.map((p) => (
                <li key={p.folio}>
                  <Link href={rutaPedido(p.folio)} onClick={() => recordarPedido(p.folio, usuario.email)}>
                    <HojaPedido lineas={p.items.map((i) => ({ slug: slugDe(i.nombre), cantidad: i.cantidad }))} rev={{ pendiente: 0.3, pagado: 0.5, preparando: 0.7, enviado: 0.85, entregado: 1 }[p.estado as string] ?? 0.1} />
                    <b className="n">{ESTADOS[p.estado]}</b>
                    <span className="precio">{pesos(p.totalCentavos)}</span>
                    <span>{fecha(p.creadoEn)}</span>
                    <span>{p.folio}</span>
                  </Link>
                  {p.estado !== 'pendiente' && (
                    <button type="button" className="boton-texto" aria-describedby={otraVez?.folio === p.folio ? 'otra-vez' : undefined} onClick={() => repetir(p)}>
                      Volver a comprar<span className="oculto"> lo del pedido {p.folio}</span>
                    </button>
                  )}
                  {otraVez?.folio === p.folio && otraVez.dice && <p id="otra-vez" className="nota-chica" role="status">{otraVez.dice}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <div className="sin-pedidos"><HojaVacia /><p>Aún no tienes pedidos. Aquí se guarda la impresión de cada uno. <Link href="/catalogo">Ver los productos</Link></p></div>
          )}
        </section>
        <section aria-labelledby="t-dir">
          <h2 id="t-dir" className="n">Mis direcciones</h2>
          {error && <p className="aviso-error" role="alert">{error}</p>}
          {usuario.direcciones?.length ? (
            <ul className="direcciones">
              {usuario.direcciones.map((d, i) => (
                <li key={i}>
                  <p>
                    <strong>{d.alias || `Dirección ${i + 1}`}</strong>
                    {d.predeterminada ? <span className="principal"> Principal</span> : null}
                    <br />
                    {d.calle}, {d.colonia}, C.P. {d.cp}, {d.ciudad}, {d.estado}
                  </p>
                  <div className="accionesDir">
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
            <p className="nota-chica">Guarda una dirección al pagar tu próxima compra y aparecerá aquí.</p>
          )}
        </section>
      </div>
    )
  }

  return (
    <div className="cuenta afuera l-cuidado">
      <div className="pegadas" aria-hidden="true">
        {['desodorante-de-coco-stick-40g', 'ciclo-menstrual', 'crema-corporal-humectante-250g'].map((x) => <Impresion key={x} slug={x} sizes="(min-width: 56.25rem) 24vw, 40vw" pronto />)}
      </div>
      <h1 className="n">{modo === 'entrar' ? 'Entra a tu' : 'Crea tu'} cuenta</h1>
      <Tabs selectedKey={modo} onSelectionChange={(k) => { setModo(k as 'entrar' | 'registro'); setError(null) }}>
        <TabList aria-label="Entrar o crear cuenta" className="pestanas">
          <Tab id="entrar" className="pestana">Entrar</Tab>
          <Tab id="registro" className="pestana">Crear cuenta</Tab>
        </TabList>
        <TabPanel id={modo}>
        <form className="forma" onSubmit={enviar} noValidate>
          {modo === 'registro' && (
            <div className="campo"><label htmlFor="nombre">Nombre</label><input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" /></div>
          )}
          <div className="campo"><label htmlFor="email">Correo</label><input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
          <div className="campo">
            <label htmlFor="password">Contraseña</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} aria-describedby={modo === 'registro' ? 'ayuda-pass' : undefined} />
            {modo === 'registro' && <span id="ayuda-pass" className="nota-chica">Mínimo 8 caracteres.</span>}
          </div>
          {error && <p className="aviso-error" role="alert">{error}</p>}
          <button className="boton" type="submit" disabled={enviando}>{modo === 'entrar' ? 'Entrar' : 'Crear cuenta'}</button>
          <p className="nota-chica">No necesitas cuenta para comprar. Con cuenta ves todos tus pedidos en un solo lugar.</p>
        </form>
        </TabPanel>
      </Tabs>
    </div>
  )
}
