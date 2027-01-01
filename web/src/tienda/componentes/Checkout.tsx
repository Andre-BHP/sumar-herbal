'use client'
/** Checkout en 3 pasos. El navegador solo manda ids, cantidades y el folio: el servidor calcula el total. */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js'
import { Elements, ExpressCheckoutElement, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
// La versión «pure» no baja Stripe (283 KB) al entrar: solo cuando se llama a loadStripe.
import type { Stripe } from '@stripe/stripe-js'
import { loadStripe } from '@stripe/stripe-js/pure'
import type { Cotizacion } from '@/comercio/tipos'
import type { VistaPedido } from '@/servicios/vistas'
import { api, ErrorApi, recordarPedido } from '../api'
import { useCarrito } from '../carrito'
import { pesos, whatsapp } from '../datos'
import { FaltaEnvio } from '@/sol/FaltaEnvio'
import { colorDe, HojaPedido, HojaVacia } from '@/sol/HojaPedido'
import { BASE, rutaPedido } from '../ruta'

const ESTADOS_MX = ['Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas', 'Chihuahua', 'Ciudad de México', 'Coahuila', 'Colima', 'Durango', 'Estado de México', 'Guanajuato', 'Guerrero', 'Hidalgo', 'Jalisco', 'Michoacán', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla', 'Querétaro', 'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas', 'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas']

type Campos = Record<string, string>
const msg = (e: unknown) => (e instanceof ErrorApi ? e.message : 'Algo salió mal. Intenta de nuevo.')

function validarDatos(d: Campos): Campos {
  const e: Campos = {}
  if ((d.nombre ?? '').trim().length < 2) e.nombre = 'Escribe tu nombre.'
  if (!/^\S+@\S+\.\S+$/.test(d.email ?? '')) e.email = 'Escribe un correo válido.'
  if ((d.telefono ?? '').replace(/\D/g, '').length < 10) e.telefono = 'Escribe 10 dígitos.'
  return e
}

const FALTA: Campos = { nombre: 'Falta tu nombre', email: 'Falta tu correo', telefono: 'Falta tu teléfono', calle: 'Falta la calle y el número', colonia: 'Falta la colonia', cp: 'Falta el código postal', ciudad: 'Falta la ciudad' }

function validarEnvio(d: Campos): Campos {
  const e: Campos = {}
  if ((d.calle ?? '').trim().length < 3) e.calle = 'Escribe la calle y el número.'
  if ((d.colonia ?? '').trim().length < 2) e.colonia = 'Escribe la colonia.'
  if (!/^\d{5}$/.test(d.cp ?? '')) e.cp = '5 dígitos.'
  if ((d.ciudad ?? '').trim().length < 2) e.ciudad = 'Escribe la ciudad.'
  return e
}

function Campo({ id, etiqueta, valor, error, bien, alCambiar, ...resto }: { id: string; etiqueta: string; valor: string; error?: string; bien?: boolean; alCambiar: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange">) {
  return (
    <div className="campo" data-bien={bien || undefined}>
      <label htmlFor={id}>{etiqueta}</label>
      <input id={id} name={id} value={valor} onChange={(e) => alCambiar(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `e-${id}` : undefined} {...resto} />
      {error && <span className="error" id={`e-${id}`}>{error}</span>}
    </div>
  )
}

function PagoStripe({ pedido, alTerminar, alError }: { pedido: VistaPedido; alTerminar: () => void; alError: (m: string) => void }) {
  const stripe = useStripe()
  const elements = useElements()
  const [pagando, setPagando] = useState(false)
  const confirmar = async () => {
    if (!stripe || !elements) return
    setPagando(true)
    const { error } = await stripe.confirmPayment({ elements, confirmParams: { return_url: location.origin + BASE + rutaPedido(pedido.folio) }, redirect: 'if_required' })
    setPagando(false)
    if (error) return alError(error.message ?? 'El pago no se completó.')
    // El webhook de Stripe marca la orden como pagada; la página del pedido espera la confirmación.
    alTerminar()
  }
  return (
    <div className="metodo">
      <h3>Google Pay, Apple Pay o tarjeta</h3>
      <ExpressCheckoutElement onConfirm={confirmar} options={{ paymentMethods: { googlePay: 'auto', applePay: 'auto', link: 'never', paypal: 'never' } }} />
      <PaymentElement options={{ layout: 'tabs', wallets: { googlePay: 'never', applePay: 'never' } }} />
      <button type="button" className="boton boton-primario" onClick={confirmar} disabled={pagando || !stripe}>
        {pagando ? 'Confirmando...' : `Pagar ${pesos(pedido.totalCentavos)}`}
      </button>
    </div>
  )
}

export interface DireccionGuardada {
  alias?: string | null
  predeterminada?: boolean | null
  calle: string
  colonia: string
  ciudad: string
  estado: string
  cp: string
  referencias?: string | null
}

type UsuarioCheckout = { id: number; nombre: string; email: string; telefono?: string | null; direcciones: DireccionGuardada[] }

const aCampos = (d: DireccionGuardada): Campos => ({ calle: d.calle, colonia: d.colonia, cp: d.cp, ciudad: d.ciudad, estado: d.estado, referencias: d.referencias ?? '' })

export function Checkout({ usuario }: { usuario: UsuarioCheckout | null }) {
  const carrito = useCarrito()
  const router = useRouter()
  const [paso, setPaso] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [trabajando, setTrabajando] = useState(false)
  const [pagando, setPagando] = useState(false)
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null)
  const [gratisDesde, setGratisDesde] = useState<number | null>(null)
  const [pedido, setPedido] = useState<VistaPedido | null>(null)
  const [pagos, setPagos] = useState<{ paypalClientId: string | null; stripeLlavePublicable: string | null } | null>(null)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [ahora, setAhora] = useState(() => Date.now())
  const [datos, setDatos] = useState<Campos>({ nombre: usuario?.nombre ?? '', email: usuario?.email ?? '', telefono: usuario?.telefono ?? '' })
  const guardadas = usuario?.direcciones ?? []
  const inicial = guardadas.find((d) => d.predeterminada) ?? guardadas[0]
  const [envio, setEnvio] = useState<Campos>(inicial ? aCampos(inicial) : { calle: '', colonia: '', cp: '', ciudad: 'Zapopan', estado: 'Jalisco', referencias: '' })
  const [guardar, setGuardar] = useState(false)
  const [cuponTexto, setCuponTexto] = useState('')
  const [cupon, setCupon] = useState<string | null>(null)
  const [errorCupon, setErrorCupon] = useState<string | null>(null)
  const [errores, setErrores] = useState<Campos>({})
  // Al pagar, la bolsa se vacía: la hoja conserva lo que se compró.
  const comprado = useRef(carrito.lineas)
  // Un correo a medias no se manda: el servidor lo rechaza y el total se quedaba sin llegar.
  const correoListo = /^\S+@\S+\.\S+$/.test(datos.email) ? datos.email : undefined
  const lineasApi = JSON.stringify(carrito.paraApi())

  // El total se recalcula en el servidor con el estado de envío (zona) y el cupón.
  useEffect(() => {
    const lineas = JSON.parse(lineasApi)
    if (!lineas.length || pedido) return
    api.cotizar(lineas, { estado: envio.estado, cupon: cupon ?? undefined, email: correoListo }).then(setCotizacion, (e) => {
      if (cupon) {
        setCupon(null)
        setErrorCupon(msg(e))
      } else setError(msg(e))
    })
  }, [lineasApi, pedido, envio.estado, cupon, correoListo])

  const aplicarCupon = async () => {
    const codigo = cuponTexto.trim()
    if (!codigo) return
    setErrorCupon(null)
    try {
      setCotizacion(await api.cotizar(carrito.paraApi(), { estado: envio.estado, cupon: codigo, email: correoListo }))
      setCupon(codigo)
    } catch (e) {
      setErrorCupon(msg(e))
    }
  }

  useEffect(() => {
    api.envio().then((e) => setGratisDesde(e.gratisDesde == null ? null : e.gratisDesde * 100), () => {})
    const t = setInterval(() => setAhora(Date.now()), 15000)
    return () => clearInterval(t)
  }, [])

  // Se baja al terminar los datos de contacto, para que esté listo en el pago.
  const conStripe = paso >= 2
  const stripePromesa = useMemo<Promise<Stripe | null> | null>(() => (conStripe && pagos?.stripeLlavePublicable ? loadStripe(pagos.stripeLlavePublicable, { locale: 'es-419' }) : null), [pagos, conStripe])

  const minutos = pedido?.apartadoHasta ? Math.min(15, Math.max(0, Math.ceil((new Date(pedido.apartadoHasta).getTime() - ahora) / 60000))) : 15
  const desde = cotizacion ? cotizacion.gratisDesdeCentavos : gratisDesde

  // Lo que falta en este paso lo dice el botón; al tocarlo, lleva al campo.
  const faltan: Campos = paso === 1 ? validarDatos(datos) : paso === 2 ? validarEnvio(envio) : {}
  const primera = Object.keys(faltan)[0]
  const enHoja = pedido ? comprado.current : carrito.lineas
  const [color, letra] = colorDe(enHoja)

  // Los campos de Stripe van en su propio marco: se les pasan los colores de la hoja.
  const oscuro = typeof document !== 'undefined' && document.documentElement.classList.contains('oscuro')
  const aspecto = { theme: oscuro ? ('night' as const) : ('stripe' as const), variables: { colorPrimary: oscuro ? '#fbf7ee' : color, colorText: oscuro ? '#ece9e0' : '#1f1b29', colorBackground: oscuro ? '#232030' : '#f6f7f3', borderRadius: '0px', fontSizeBase: '17px' } }

  const enfocarError = () => setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0)

  const terminar = (p: VistaPedido) => {
    carrito.vaciar()
    router.push(rutaPedido(p.folio))
  }

  const alInicio = () => window.scrollTo({ top: 0, behavior: 'instant' })

  const siguiente1 = (e: FormEvent) => {
    e.preventDefault()
    const v = validarDatos(datos)
    setErrores(v)
    if (Object.keys(v).length) return enfocarError()
    setError(null)
    setPaso(2)
    alInicio()
  }

  const siguiente2 = async (e: FormEvent) => {
    e.preventDefault()
    const v = validarEnvio(envio)
    setErrores(v)
    if (Object.keys(v).length) return enfocarError()
    setTrabajando(true)
    setError(null)
    try {
      const p = await api.crearPedido({ lineas: carrito.paraApi(), cliente: { nombre: datos.nombre, email: datos.email, telefono: datos.telefono }, envio: envio as never, cupon: cupon ?? undefined })
      recordarPedido(p.folio, datos.email.trim().toLowerCase())
      comprado.current = carrito.lineas
      setPedido(p)
      setCotizacion({ lineas: [], subtotalCentavos: p.subtotalCentavos, descuentoCentavos: p.descuentoCentavos, envioCentavos: p.envioCentavos, totalCentavos: p.totalCentavos, cupon: null, zona: null, gratisDesdeCentavos: null })
      if (usuario && guardar) {
        const nueva = { ...envio, alias: `Dirección ${guardadas.length + 1}`, predeterminada: guardadas.length === 0 }
        api.guardarDirecciones(usuario.id, [...guardadas, nueva as DireccionGuardada]).catch(() => {})
      }
      setPaso(3)
      alInicio()
      const conf = await api.configPagos()
      setPagos(conf)
      if (conf.stripeLlavePublicable) setClientSecret((await api.stripeIntento(p.folio)).clientSecret)
    } catch (err) {
      setError(msg(err))
    } finally {
      setTrabajando(false)
    }
  }

  const pagarTarjetaSimulado = async (p: VistaPedido) => {
    setPagando(true)
    try {
      await api.stripeSimulado(p.folio)
      terminar(p)
    } catch (e) {
      setError(msg(e))
    } finally {
      setPagando(false)
    }
  }

  const pagarSimulado = async (p: VistaPedido) => {
    setPagando(true)
    try {
      const { id } = await api.paypalOrden(p.folio)
      await api.paypalCapturar(id)
      terminar(p)
    } catch (e) {
      setError(msg(e))
    } finally {
      setPagando(false)
    }
  }

  if (!carrito.lineas.length && !pedido) {
    return (
      <div className="compra-pagina compra-vacia">
        <HojaVacia />
        <div>
          <h1 className="n">Tu bolsa está vacía</h1>
          <p>Lo que agregues deja aquí su sombra, y desde aquí lo pagas.</p>
          <Link href="/catalogo" className="boton">Ver los productos</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="compra-pagina" data-paso={paso} style={{ '--c': color, '--sobre': letra, '--pie': color, '--pie-letra': letra } as CSSProperties}>
      <HojaPedido lineas={enHoja} rev={[0.34, 0.66, 1][paso - 1]} />
      <div className="rejilla">
        <header>
          <h1 className="n"><span className="oculto">Finalizar compra: </span>{['Datos', 'Envío', 'Pago'][paso - 1]}</h1>
          <ol className="tira-pasos" aria-label="Pasos">
            {['Datos', 'Envío', 'Pago'].map((n, i) => (
              <li key={n} data-hecho={paso > i + 1 || undefined} aria-current={paso === i + 1 ? 'step' : undefined}>
                {n}
                {paso > i + 1 && <span className="oculto"> listo</span>}
              </li>
            ))}
          </ol>
        </header>
        <section className="principal" aria-live="polite">
          {error && <p className="aviso-error" role="alert">{error}</p>}

          {paso === 1 && (
            <form onSubmit={siguiente1} noValidate className="forma">
              <p className="nota-chica">
                Puedes comprar sin cuenta. Te mandamos la confirmación a tu correo.{' '}
                {!usuario && <Link href="/cuenta?volver=/checkout">¿Ya tienes cuenta? Entra</Link>}
              </p>
              <Campo id="nombre" etiqueta="Nombre completo" autoComplete="name" valor={datos.nombre} error={errores.nombre} bien={!faltan.nombre && !!datos.nombre} alCambiar={(v) => setDatos({ ...datos, nombre: v })} />
              <Campo id="email" etiqueta="Correo" type="email" inputMode="email" autoComplete="email" valor={datos.email} error={errores.email} bien={!faltan.email && !!datos.email} alCambiar={(v) => setDatos({ ...datos, email: v })} />
              <Campo id="telefono" etiqueta="Teléfono (10 dígitos)" type="tel" inputMode="tel" autoComplete="tel-national" valor={datos.telefono} error={errores.telefono} bien={!faltan.telefono && !!datos.telefono} alCambiar={(v) => setDatos({ ...datos, telefono: v })} />
              <button className="boton" data-falta={primera} type="submit">{primera ? FALTA[primera] : 'Continuar al envío'}</button>
            </form>
          )}

          {paso === 2 && (
            <form onSubmit={siguiente2} noValidate className="forma">
              {guardadas.length > 0 && (
                <div className="campo">
                  <label htmlFor="guardada">Tus direcciones</label>
                  <select id="guardada" defaultValue={inicial ? String(guardadas.indexOf(inicial)) : ''} onChange={(e) => e.target.value && setEnvio(aCampos(guardadas[Number(e.target.value)]))}>
                    {guardadas.map((d, i) => <option key={i} value={i}>{d.alias || d.calle}</option>)}
                    <option value="">Otra dirección</option>
                  </select>
                </div>
              )}
              <Campo id="calle" etiqueta="Calle y número" autoComplete="address-line1" valor={envio.calle} error={errores.calle} bien={!faltan.calle && !!envio.calle} alCambiar={(v) => setEnvio({ ...envio, calle: v })} />
              <div className="doble">
                <Campo id="colonia" etiqueta="Colonia" autoComplete="address-level3" valor={envio.colonia} error={errores.colonia} bien={!faltan.colonia && !!envio.colonia} alCambiar={(v) => setEnvio({ ...envio, colonia: v })} />
                <Campo id="cp" etiqueta="Código postal" inputMode="numeric" maxLength={5} autoComplete="postal-code" valor={envio.cp} error={errores.cp} bien={!faltan.cp && !!envio.cp} alCambiar={(v) => setEnvio({ ...envio, cp: v })} />
              </div>
              <div className="doble">
                <Campo id="ciudad" etiqueta="Ciudad o municipio" autoComplete="address-level2" valor={envio.ciudad} error={errores.ciudad} bien={!faltan.ciudad && !!envio.ciudad} alCambiar={(v) => setEnvio({ ...envio, ciudad: v })} />
                <div className="campo">
                  <label htmlFor="estado">Estado</label>
                  <select id="estado" value={envio.estado} autoComplete="address-level1" onChange={(e) => setEnvio({ ...envio, estado: e.target.value })}>
                    {ESTADOS_MX.map((e) => <option key={e} value={e}>{e}</option>)}
                  </select>
                </div>
              </div>
              <div className="campo">
                <label htmlFor="referencias">Referencias (opcional)</label>
                <textarea id="referencias" maxLength={300} placeholder="Entre calles, color de la casa..." value={envio.referencias} onChange={(e) => setEnvio({ ...envio, referencias: e.target.value })} />
              </div>
              {usuario && guardadas.length < 5 && (
                <label className="casilla">
                  <input type="checkbox" checked={guardar} onChange={(e) => setGuardar(e.target.checked)} /> Guardar esta dirección en mi cuenta
                </label>
              )}
              <div className="acciones">
                <button className="boton-texto" type="button" onClick={() => setPaso(1)}>Volver</button>
                <button className="boton" data-falta={primera} type="submit" disabled={trabajando}>{trabajando ? 'Apartando tus productos...' : primera ? FALTA[primera] : 'Continuar al pago'}</button>
              </div>
            </form>
          )}

          {paso === 3 && pedido && (
            <div className="forma">
              <p className="nota-chica">
                Pedido <span className="folio">{pedido.folio}</span>. Apartamos tus productos por {minutos} minutos.
              </p>
              {pagando && <p className="procesando" role="status">Confirmando tu pago...</p>}
              {!pagos ? (
                <div className="esqueleto" style={{ height: 120 }} />
              ) : (
                <>
                  {stripePromesa && clientSecret && (
                    <Elements stripe={stripePromesa} options={{ clientSecret, appearance: aspecto }}>
                      <PagoStripe pedido={pedido} alTerminar={() => terminar(pedido)} alError={setError} />
                    </Elements>
                  )}
                  {pagos.paypalClientId === 'simulado' && (
                    <div className="metodo">
                      <h3>Tarjeta o Google Pay (modo de prueba local)</h3>
                      <p className="nota-chica">Simula el cobro de Stripe y su webhook. No existe en producción.</p>
                      <button type="button" className="boton boton-primario" data-prueba="pagar-stripe-simulado" onClick={() => pagarTarjetaSimulado(pedido)} disabled={pagando}>
                        Pagar {pesos(pedido.totalCentavos)} con tarjeta (simulado)
                      </button>
                    </div>
                  )}
                  {pagos.paypalClientId === 'simulado' ? (
                    <div className="metodo">
                      <h3>PayPal (modo de prueba local)</h3>
                      <p className="nota-chica">Pago simulado para probar el recorrido sin credenciales. No existe en producción.</p>
                      <button type="button" className="boton boton-primario" data-prueba="pagar-simulado" onClick={() => pagarSimulado(pedido)} disabled={pagando}>
                        Pagar {pesos(pedido.totalCentavos)} (simulado)
                      </button>
                    </div>
                  ) : pagos.paypalClientId ? (
                    <div className="metodo">
                      <h3>PayPal</h3>
                      <PayPalScriptProvider options={{ clientId: pagos.paypalClientId, currency: 'MXN', intent: 'capture', locale: 'es_MX', components: 'buttons' }}>
                        <PayPalButtons
                          style={{ layout: 'vertical', color: 'blue', shape: 'pill', label: 'paypal', height: 48 }}
                          createOrder={async () => (await api.paypalOrden(pedido.folio)).id}
                          onApprove={async (d) => {
                            setPagando(true)
                            try {
                              await api.paypalCapturar(d.orderID)
                              terminar(pedido)
                            } catch (e) {
                              setError(msg(e))
                            } finally {
                              setPagando(false)
                            }
                          }}
                          onError={() => setError('PayPal no pudo completar el pago. Intenta de nuevo o usa otro método.')}
                        />
                      </PayPalScriptProvider>
                    </div>
                  ) : null}
                  {!pagos.paypalClientId && !pagos.stripeLlavePublicable && (
                    <>
                      <p className="nota-chica">Mándanos tu folio por WhatsApp y te decimos cómo pagar.</p>
                      <a className="boton pagar-wa" href={whatsapp(`Hola, quiero pagar mi pedido ${pedido.folio}.`)} target="_blank" rel="noopener">
                        <svg className="i" aria-hidden="true"><use href="#i-wa" /></svg>
                        Pagar por WhatsApp
                      </a>
                      {process.env.NEXT_PUBLIC_DEMO === '1' && (
                        <div className="metodo">
                          <h3>Ver cómo termina la compra</h3>
                          <p className="nota-chica">Marca el pedido como pagado sin cobrar nada. Es solo para probar la tienda.</p>
                          <button type="button" className="boton boton-primario" data-prueba="pagar-simulado" onClick={() => pagarSimulado(pedido)} disabled={pagando}>
                            Pago de prueba, sin cobro
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
              <section className="despues" aria-labelledby="t-despues">
                <h2 id="t-despues" className="n">Qué pasa después</h2>
                <ol>
                  <li>Te llega la confirmación a tu correo.</li>
                  <li>Preparamos tu pedido y te avisamos.</li>
                  <li>Sale con guía, para que lo sigas.</li>
                </ol>
              </section>
              {process.env.NEXT_PUBLIC_DEMO !== '1' && <p className="nota-chica">Nunca vemos ni guardamos los datos de tu tarjeta.</p>}
            </div>
          )}
        </section>

        <aside className="resumen" aria-label="Resumen del pedido">
          <h2 className="n">Resumen</h2>
          <ul>
            {(pedido?.items ?? carrito.lineas.map((l) => ({ productoId: l.productoId, nombre: l.nombre, cantidad: l.cantidad, subtotalCentavos: l.precioCentavos * l.cantidad }))).map((l) => (
              <li key={l.productoId}>
                <span>{l.cantidad} × {l.nombre}</span>
                <span className="precio">{pesos(l.subtotalCentavos)}</span>
              </li>
            ))}
          </ul>
          {cotizacion ? (
            <dl>
              <div><dt>Subtotal</dt><dd className="precio">{pesos(cotizacion.subtotalCentavos)}</dd></div>
              {cotizacion.descuentoCentavos > 0 && (
                <div><dt>Descuento{cupon ? ` (${cupon.toUpperCase()})` : ''}</dt><dd className="precio">−{pesos(cotizacion.descuentoCentavos)}</dd></div>
              )}
              <div><dt>{cotizacion.zona ? `Envío (${cotizacion.zona})` : `Envío a ${envio.estado}`}</dt><dd className="precio">{cotizacion.envioCentavos ? pesos(cotizacion.envioCentavos) : 'Gratis'}</dd></div>
              <div className="total-final"><dt>Total</dt><dd className="precio">{pesos(cotizacion.totalCentavos)}</dd></div>
            </dl>
          ) : (
            <div className="esqueleto" style={{ height: 96 }} />
          )}
          {desde != null && cotizacion && <FaltaEnvio llevas={cotizacion.subtotalCentavos - cotizacion.descuentoCentavos} desde={desde} />}
          {!pedido && (
            <div className="campo cupon">
              <label htmlFor="cupon">Cupón</label>
              <div className="cupon-fila">
                <input id="cupon" value={cuponTexto} onChange={(e) => setCuponTexto(e.target.value)} autoComplete="off" aria-invalid={!!errorCupon} aria-describedby={errorCupon ? 'e-cupon' : cupon ? 'ok-cupon' : undefined} />
                <button type="button" className="boton boton-secundario" onClick={aplicarCupon} disabled={!cuponTexto.trim()}>Aplicar</button>
              </div>
              {errorCupon && <span className="error" id="e-cupon" role="alert">{errorCupon}</span>}
              {cupon && !errorCupon && <span className="cupon-ok" id="ok-cupon" role="status">Cupón {cupon.toUpperCase()} aplicado.</span>}
            </div>
          )}
          <a className="ayuda-whats" href={whatsapp('Hola, tengo una duda con mi compra en línea.')} target="_blank" rel="noopener">¿Dudas? Escríbenos por WhatsApp</a>
        </aside>
      </div>
    </div>
  )
}
