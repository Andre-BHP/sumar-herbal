'use client'
/** Cupones como vales: qué da cada uno, hasta cuándo y cuánto se ha usado. */
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { TipoCupon } from '@/comercio/tipos'
import { pedir, type Fallo } from '../api'
import { cifra, comoVa, enCampo, queDa } from '../campos'
import { numero, pesos } from '../formato'
import { Icono } from '../Icono'
import { Vacio } from '../piezas'
import type { Cupon } from '../tipos'
import { Dialogo } from './Dialogo'
import { useVivo } from './Vivo'

export function Cupones({ l, edita, ahora }: { l: Cupon[]; edita: boolean; ahora: string }) {
  const [abre, setAbre] = useState<Cupon | 'nuevo' | null>(null)
  return (
    <>
      <header className="cabeza con-accion">
        <h1>Cupones</h1>
        {edita && (
          <button type="button" className="b principal" onClick={() => setAbre('nuevo')}>
            <Icono n="agrega" /> Nuevo cupón
          </button>
        )}
      </header>
      {!l.length ? (
        <Vacio titulo="Todavía no hay cupones">Un cupón baja el total de la compra cuando el cliente escribe su código al pagar.</Vacio>
      ) : (
        <ul className="vales">
          {l.map((c) => {
            const va = comoVa(c, ahora)
            return (
              <li key={c.id} className={va.sirve ? 'vale' : 'vale apagado'}>
                <div className="talon">
                  <strong>{c.tipo === 'envio_gratis' ? 'Envío gratis' : c.tipo === 'porcentaje' ? `${c.valor} %` : pesos(c.valor * 100)}</strong>
                </div>
                <div className="vale-datos">
                  <h2>{edita ? <button type="button" onClick={() => setAbre(c)}>{c.codigo}</button> : c.codigo}</h2>
                  <p>{queDa(c)}</p>
                  <p className={va.sirve ? 'nota' : 'seña'}>{va.texto}</p>
                </div>
                <p className="vale-uso">
                  <b>{!c.usos ? 'Sin usar' : c.usos === 1 ? '1 uso' : `${numero(c.usos)} usos`}</b>
                  {c.usosMaximos ? (c.usos ? ` de ${numero(c.usosMaximos)}` : `, alcanza para ${numero(c.usosMaximos)}`) : ''}
                  {c.descontadoCentavos > 0 && <span>{pesos(c.descontadoCentavos)} descontados</span>}
                </p>
              </li>
            )
          })}
        </ul>
      )}
      {abre && <Editar c={abre === 'nuevo' ? null : abre} alCerrar={() => setAbre(null)} />}
    </>
  )
}

/** Un día del calendario de Guadalajara (UTC-6, sin horario de verano) a la hora exacta en que empieza o termina. */
const inicio = (d: string) => (d ? new Date(`${d}T00:00:00-06:00`).toISOString() : null)
const final = (d: string) => (d ? new Date(`${d}T23:59:59-06:00`).toISOString() : null)
const dia = (iso: string) => (iso ? new Date(new Date(iso).getTime() - 6 * 3600_000).toISOString().slice(0, 10) : '')
const TIPOS: [TipoCupon, string][] = [
  ['porcentaje', 'Un porcentaje'],
  ['monto', 'Una cantidad'],
  ['envio_gratis', 'Envío gratis'],
]

function Editar({ c, alCerrar }: { c: Cupon | null; alCerrar: () => void }) {
  const router = useRouter()
  const { avisar, hacer } = useVivo()
  const [v, setV] = useState({
    codigo: c?.codigo ?? '', tipo: c?.tipo ?? ('porcentaje' as TipoCupon), valor: c ? enCampo(c.valor) : '10', minimo: c?.minimo ? enCampo(c.minimo) : '', usosMaximos: String(c?.usosMaximos ?? ''), usosPorCliente: String(c?.usosPorCliente ?? (c ? '' : '1')),
    desde: dia(c?.desde ?? ''), hasta: dia(c?.hasta ?? ''), activo: c?.activo ?? true,
  })
  const [va, setVa] = useState(false)
  const [mal, setMal] = useState('')
  const pon = <K extends keyof typeof v>(k: K, x: (typeof v)[K]) => setV((a) => ({ ...a, [k]: x }))
  const valor = v.tipo === 'envio_gratis' ? 0 : cifra(v.valor, v.tipo === 'porcentaje')
  const minimo = v.minimo.trim() ? cifra(v.minimo) : 0
  const entero = (t: string) => (t.trim() ? cifra(t, true) : null)
  const falta =
    !/^[A-ZÑ0-9_-]{3,30}$/.test(v.codigo) ? (v.codigo ? 'El código lleva de 3 a 30 letras o números' : 'Falta el código')
    : valor === null || (v.tipo !== 'envio_gratis' && valor < 1) || (v.tipo === 'porcentaje' && valor > 100) ? (v.tipo === 'porcentaje' ? 'El porcentaje va de 1 a 100' : 'Falta la cantidad')
    : minimo === null ? 'Revisa la compra mínima'
    : (v.usosMaximos.trim() && !entero(v.usosMaximos)) || (v.usosPorCliente.trim() && !entero(v.usosPorCliente)) ? 'Revisa los usos'
    : v.desde && v.hasta && v.hasta < v.desde ? 'Termina antes de empezar'
    : ''
  const datos = { codigo: v.codigo, tipo: v.tipo, valor: valor ?? 0, minimo: minimo ?? 0, usosMaximos: entero(v.usosMaximos), usosPorCliente: entero(v.usosPorCliente), desde: inicio(v.desde), hasta: final(v.hasta), activo: v.activo }
  const guardar = async () => {
    if (va || falta) return
    setVa(true)
    setMal('')
    try {
      await hacer(() => pedir('/api/panel/cupones', { id: c?.id ?? null, datos }))
      avisar(c || !v.activo ? `${v.codigo} quedó guardado${v.activo ? '' : ', apagado'}` : `${v.codigo} ya se puede usar en la tienda`)
      router.refresh()
      alCerrar()
    } catch (e) {
      setMal((e as Fallo).message)
      setVa(false)
    }
  }
  return (
    <Dialogo titulo={c ? `Cupón ${c.codigo}` : 'Nuevo cupón'} alCerrar={() => !va && alCerrar()}>
      <form
        className="forma-dialogo"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void guardar()
        }}
      >
        <label className="campo">
          <span>Código</span>
          <input value={v.codigo} maxLength={30} autoComplete="off" autoCapitalize="characters" placeholder="HOLA10" onChange={(e) => pon('codigo', e.target.value.toUpperCase().replace(/\s/g, ''))} />
        </label>
        <fieldset className="opciones">
          <legend>Qué da</legend>
          {TIPOS.map(([t, texto]) => (
            <label key={t}>
              <input type="radio" name="tipo" checked={v.tipo === t} onChange={() => pon('tipo', t)} />
              <span>{texto}</span>
            </label>
          ))}
        </fieldset>
        <div className="par">
          {v.tipo !== 'envio_gratis' && (
            <label className="campo">
              <span>{v.tipo === 'porcentaje' ? 'Porcentaje' : 'Cantidad en pesos'}</span>
              <input value={v.valor} inputMode="decimal" maxLength={8} onChange={(e) => pon('valor', e.target.value)} />
            </label>
          )}
          <label className="campo">
            <span>Compra mínima</span>
            <input value={v.minimo} inputMode="decimal" maxLength={9} placeholder="Sin mínimo" onChange={(e) => pon('minimo', e.target.value)} />
          </label>
        </div>
        <div className="par fechas">
          <label className="campo">
            <span>Empieza</span>
            <input type="date" value={v.desde} onChange={(e) => pon('desde', e.target.value)} />
          </label>
          <label className="campo">
            <span>Último día</span>
            <input type="date" value={v.hasta} onChange={(e) => pon('hasta', e.target.value)} />
          </label>
        </div>
        <div className="par">
          <label className="campo">
            <span>Usos en total</span>
            <input value={v.usosMaximos} inputMode="numeric" maxLength={6} placeholder="Sin límite" onChange={(e) => pon('usosMaximos', e.target.value)} />
          </label>
          <label className="campo">
            <span>Usos por cliente</span>
            <input value={v.usosPorCliente} inputMode="numeric" maxLength={6} placeholder="Sin límite" onChange={(e) => pon('usosPorCliente', e.target.value)} />
          </label>
        </div>
        <label className="palanca">
          <input type="checkbox" role="switch" checked={v.activo} onChange={(e) => pon('activo', e.target.checked)} />
          <span>
            <b>Se puede usar</b>
            <small>Apágalo para detenerlo sin perder su historia.</small>
          </span>
        </label>
        {!falta && <p className="aparte">{queDa(datos)}</p>}
        <p className="error" role="alert">
          {mal}
        </p>
        <div className="botones">
          <button type="submit" className="b principal" data-falta={!!falta || undefined} aria-busy={va}>
            {falta || (c ? 'Guardar cupón' : 'Crear cupón')}
          </button>
          <button type="button" className="b linea" onClick={alCerrar}>
            Cancelar
          </button>
        </div>
      </form>
    </Dialogo>
  )
}

export const Anuncia = () => null
