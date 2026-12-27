'use client'
/** Lo que se hace con un pedido: la acción que sigue, contactar al cliente y, aparte, cancelar o reembolsar. */
import { useState } from 'react'
import { devuelveExistencias, siguientes } from '@/comercio/reglas'
import { puedeCambiarEstado, type Rol } from '@/payload/permisos'
import { direccion, fecha, pesos } from '../formato'
import { Icono } from '../Icono'
import { Estado } from '../piezas'
import type { DetallePedido } from '../tipos'
import { Dialogo } from './Dialogo'
import { Enviar } from './Enviar'
import { useVivo } from './Vivo'

export function EstadoVivo({ p }: { p: DetallePedido }) {
  return <Estado e={useVivo().ver(p)} />
}

export function Sigue({ p, habitual }: { p: DetallePedido; habitual: string }) {
  const { cambiar, ver } = useVivo()
  const e = ver(p)
  if (e === 'pagado')
    return (
      <section className="sigue" aria-labelledby="sigue-t">
        <h2 id="sigue-t">Sigue prepararlo</h2>
        <p>Junta {p.piezas === 1 ? 'la pieza' : `las ${p.piezas} piezas`} y empácalas.</p>
        <button type="button" className="b principal" onClick={() => cambiar([p], 'preparando')}>
          Empezar a preparar
        </button>
      </section>
    )
  if (e === 'preparando')
    return (
      <section className="sigue" aria-labelledby="sigue-t">
        <h2 id="sigue-t">Sigue enviarlo</h2>
        <Enviar p={p} habitual={habitual} />
      </section>
    )
  if (e === 'enviado')
    return (
      <section className="sigue" aria-labelledby="sigue-t">
        <h2 id="sigue-t">Va en camino</h2>
        {p.guia && (
          <p>
            {p.paqueteria}, guía <Copia texto={p.guia} que="Guía copiada" />
          </p>
        )}
        <button type="button" className="b principal" onClick={() => cambiar([p], 'entregado')}>
          Marcar como entregado
        </button>
      </section>
    )
  const [titulo, texto] = {
    pendiente: ['Falta el pago', 'Se pasa solo a Por preparar cuando PayPal o el banco lo confirman.'],
    entregado: ['Entregado', p.guia ? `${p.paqueteria}, guía ${p.guia}.` : 'El pedido ya llegó.'],
    cancelado: ['Cancelado', 'No se cobró y las piezas volvieron a las existencias.'],
    reembolsado: ['Reembolsado', 'El dinero se devolvió al cliente.'],
  }[e]
  return (
    <section className="sigue quieto" aria-labelledby="sigue-t">
      <h2 id="sigue-t">{titulo}</h2>
      <p>{texto}</p>
    </section>
  )
}

/** Un dato que se copia al tocarlo. */
export function Copia({ texto, que }: { texto: string; que: string }) {
  const { avisar } = useVivo()
  return (
    <button type="button" className="copia" onClick={() => copiar(texto).then(() => avisar(que), () => avisar('No se pudo copiar. Selecciónalo y cópialo a mano.', true))}>
      <span>{texto}</span>
      <Icono n="copiar" />
      <span className="oculto">Copiar</span>
    </button>
  )
}
const copiar = (t: string) => navigator.clipboard.writeText(t)

export function CopiaDireccion({ p }: { p: DetallePedido }) {
  const { avisar } = useVivo()
  return (
    <button type="button" className="b linea" onClick={() => copiar(direccion(p)).then(() => avisar('Dirección copiada'), () => avisar('No se pudo copiar. Selecciónala y cópiala a mano.', true))}>
      <Icono n="copiar" /> Copiar dirección
    </button>
  )
}

export function Deshacer({ p, rol }: { p: DetallePedido; rol: Rol }) {
  const { cambiarYa, ver } = useVivo()
  const [abre, setAbre] = useState(false)
  const [nota, setNota] = useState('')
  const [va, setVa] = useState(false)
  const e = ver(p)
  const a = (['cancelado', 'reembolsado'] as const).find((x) => siguientes(e).includes(x) && puedeCambiarEstado(rol, x))
  if (!a) return null
  const cancela = a === 'cancelado'
  return (
    <>
      <button type="button" className="b texto peligro" onClick={() => setAbre(true)}>
        {cancela ? 'Cancelar pedido' : 'Reembolsar pedido'}
      </button>
      {abre && (
        <Dialogo titulo={cancela ? `¿Cancelar ${p.folio}?` : `¿Reembolsar ${p.folio}?`} alCerrar={() => !va && setAbre(false)}>
          <p>
            Es el pedido de <b>{p.cliente}</b> por <b>{pesos(p.totalCentavos, true)}</b>.{' '}
            {cancela ? 'Aún no se paga, así que no hay dinero que devolver.' : `Primero devuelve el dinero en ${p.pago?.proveedor ?? 'PayPal o Stripe'}; aquí solo queda anotado.`}
          </p>
          <p>
            {devuelveExistencias(e, a) ? 'Las piezas vuelven a las existencias. ' : 'Las existencias no cambian, porque el paquete ya salió. '}
            Al cliente le llega un correo y esto no se puede deshacer.
          </p>
          <label className="campo">
            <span>{cancela ? 'Motivo (opcional)' : 'Número de reembolso (opcional)'}</span>
            <input value={nota} maxLength={200} onChange={(x) => setNota(x.target.value)} />
          </label>
          <div className="botones">
            <button
              type="button"
              className="b peligro solido"
              aria-busy={va}
              onClick={async () => {
                if (va) return
                setVa(true)
                await cambiarYa([p], a, { nota })
                setVa(false)
                setAbre(false)
              }}
            >
              {cancela ? 'Cancelar pedido' : `Marcar ${pesos(p.totalCentavos, true)} como reembolsado`}
            </button>
            <button type="button" className="b linea" onClick={() => setAbre(false)}>
              No, dejarlo así
            </button>
          </div>
        </Dialogo>
      )}
    </>
  )
}

export const Cuando = ({ iso }: { iso: string }) => <time dateTime={iso}>{fecha(iso)}</time>

export const Anuncia = () => null
