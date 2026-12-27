'use client'
/** Lo que se cobra de envío: una tarifa para todo el país y zonas con la suya. */
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { pedir, type Fallo } from '../api'
import { cifra, enCampo } from '../campos'
import { pesos, y } from '../formato'
import { Icono } from '../Icono'
import type { TarifaEnvio } from '../tipos'
import { Dialogo } from './Dialogo'
import { useSinGuardar } from './useSinGuardar'
import { useVivo } from './Vivo'

interface ZonaV {
  clave: number
  nombre: string
  costo: string
  gratisDesde: string
  estados: string[]
}
const texto = (n: number | null) => (n === null ? '' : enCampo(n))
let serie = 0
const de = (t: TarifaEnvio) => ({ costo: texto(t.costo), gratisDesde: texto(t.gratisDesde), paqueteria: t.paqueteria, zonas: t.zonas.map((z): ZonaV => ({ clave: ++serie, nombre: z.nombre, costo: texto(z.costo), gratisDesde: texto(z.gratisDesde), estados: z.estados })) })
const cobra = (costo: number, gratis: number | null) => `${costo ? `Paga ${pesos(costo * 100)}` : 'No paga envío'}${costo && gratis ? ` y es gratis desde ${pesos(gratis * 100)} de compra` : ''}.`

export function Envios({ t, estados }: { t: TarifaEnvio; estados: readonly string[] }) {
  const router = useRouter()
  const { avisar, hacer } = useVivo()
  const [base, setBase] = useState(() => de(t))
  const [v, setV] = useState(base)
  const [va, setVa] = useState(false)
  const [mal, setMal] = useState('')
  const lista = useRef<HTMLUListElement>(null)
  const sucio = JSON.stringify(v) !== JSON.stringify(base)
  const guardia = useSinGuardar(sucio)
  const zona = (k: number, x: Partial<ZonaV>) => setV((a) => ({ ...a, zonas: a.zonas.map((z) => (z.clave === k ? { ...z, ...x } : z)) }))
  const dinero = (x: string) => (x.trim() ? cifra(x) : null)
  const bien = (x: string, obligado: boolean) => (x.trim() ? cifra(x) !== null : !obligado)
  const falta = !bien(v.costo, true)
    ? 'Falta la tarifa general'
    : !bien(v.gratisDesde, false)
      ? 'Revisa el envío gratis'
      : v.zonas.map((z) => (!z.nombre.trim() ? 'Falta el nombre de una zona' : !bien(z.costo, true) || !bien(z.gratisDesde, false) ? `Revisa la tarifa de ${z.nombre}` : !z.estados.length ? `Faltan los estados de ${z.nombre}` : '')).find(Boolean) || ''
  const guardar = async (): Promise<boolean> => {
    if (va || falta) return false
    setVa(true)
    setMal('')
    try {
      await hacer(() =>
        pedir('/api/panel/envios', { costo: dinero(v.costo), gratisDesde: dinero(v.gratisDesde), paqueteria: v.paqueteria, zonas: v.zonas.map((z) => ({ nombre: z.nombre, costo: dinero(z.costo), gratisDesde: dinero(z.gratisDesde), estados: z.estados })) }),
      )
      setBase(v)
      avisar('Guardado. Los pedidos nuevos ya usan estas tarifas.')
      router.refresh()
      return true
    } catch (e) {
      setMal((e as Fallo).message)
      return false
    } finally {
      setVa(false)
    }
  }
  const pesosEn = (etiqueta: string, valor: string, al: (x: string) => void, vacio?: string) => (
    <label className="campo">
      <span>{etiqueta}</span>
      <span className="con-signo">
        <i aria-hidden="true">$</i>
        <input value={valor} inputMode="decimal" maxLength={9} placeholder={vacio} autoComplete="off" onChange={(e) => al(e.target.value)} />
      </span>
    </label>
  )
  return (
    <form
      className="ficha envios"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void guardar()
      }}
    >
      <fieldset className="ancha">
        <legend>Todo el país</legend>
        <div className="tres">
          {pesosEn('Tarifa general', v.costo, (costo) => setV((a) => ({ ...a, costo })))}
          {pesosEn('Gratis desde', v.gratisDesde, (gratisDesde) => setV((a) => ({ ...a, gratisDesde })), 'Nunca')}
          <label className="campo">
            <span>Paquetería de siempre</span>
            <input value={v.paqueteria} maxLength={60} placeholder="Estafeta" onChange={(e) => setV((a) => ({ ...a, paqueteria: e.target.value }))} />
          </label>
        </div>
        {bien(v.costo, true) && <p className="nota">{cobra(dinero(v.costo) ?? 0, dinero(v.gratisDesde))} Es para los estados que no están en ninguna zona.</p>}
      </fieldset>
      <fieldset className="ancha">
        <legend>Zonas con otra tarifa</legend>
        <ul ref={lista} className="zonas">
          {v.zonas.map((z) => (
            <li key={z.clave}>
              <div className="tres">
                <label className="campo">
                  <span>Nombre de la zona</span>
                  <input value={z.nombre} maxLength={60} placeholder="Zona metropolitana" onChange={(e) => zona(z.clave, { nombre: e.target.value })} />
                </label>
                {pesosEn('Tarifa', z.costo, (costo) => zona(z.clave, { costo }))}
                {pesosEn('Gratis desde', z.gratisDesde, (gratisDesde) => zona(z.clave, { gratisDesde }), 'Nunca')}
              </div>
              <details className="estados">
                <summary>
                  {z.estados.length ? `Se usa en ${z.estados.length > 4 ? `${z.estados.length} estados` : y(z.estados)}` : 'Elegir en qué estados se usa'}
                </summary>
                <div>
                  {estados.map((e) => {
                    const otra = v.zonas.find((x) => x.clave !== z.clave && x.estados.includes(e))
                    return (
                      <label key={e}>
                        <input type="checkbox" checked={z.estados.includes(e)} disabled={!!otra} onChange={(x) => zona(z.clave, { estados: x.target.checked ? [...z.estados, e] : z.estados.filter((q) => q !== e) })} />
                        <span>
                          {e}
                          {otra && <small> en {otra.nombre || 'otra zona'}</small>}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </details>
              <button type="button" className="b texto" onClick={() => setV((a) => ({ ...a, zonas: a.zonas.filter((x) => x.clave !== z.clave) }))}>
                Quitar {z.nombre || 'esta zona'}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="b linea"
          onClick={() => {
            setV((a) => ({ ...a, zonas: [...a.zonas, { clave: ++serie, nombre: '', costo: '', gratisDesde: '', estados: [] }] }))
            setTimeout(() => lista.current?.querySelector<HTMLInputElement>('li:last-child input')?.focus())
          }}
        >
          <Icono n="agrega" /> Agregar zona
        </button>
      </fieldset>
      <div className="guardar" data-sucio={sucio || undefined}>
        <p role="status">{mal ? <span className="error">{mal}</span> : sucio ? 'Cambios sin guardar' : 'Todo guardado'}</p>
        {sucio && (
          <>
            <button type="button" className="b linea" onClick={() => setV(base)}>
              Descartar
            </button>
            <button type="submit" className="b principal" data-falta={!!falta || undefined} aria-busy={va}>
              {falta || 'Guardar tarifas'}
            </button>
          </>
        )}
      </div>
      {guardia.destino && (
        <Dialogo titulo="Las tarifas nuevas no se han guardado" alCerrar={guardia.quedarse}>
          <p>Si sales ahora se sigue cobrando lo de antes.</p>
          <div className="botones">
            <button type="button" className="b principal" aria-busy={va} onClick={async () => ((await guardar()) ? guardia.seguir() : guardia.quedarse())}>
              {falta || 'Guardar y salir'}
            </button>
            <button type="button" className="b linea" onClick={guardia.seguir}>
              Salir sin guardar
            </button>
          </div>
        </Dialogo>
      )}
    </form>
  )
}

export const Anuncia = () => null
