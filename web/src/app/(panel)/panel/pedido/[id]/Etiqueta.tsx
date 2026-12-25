import type { DetallePedido } from '@/panel/tipos'
import { telefono } from '@/panel/formato'
import s from './impresion.module.css'

/** Etiqueta de envío para pegar en la caja. */
export function Etiqueta({ p, habitual }: { p: DetallePedido; habitual: string }) {
  return (
    <section className={s.etiqueta} aria-label={`Etiqueta de ${p.folio}`}>
      <p className={s.remite}>
        <strong>Remite:</strong> Sumar Herbal, Zapopan, Jalisco. WhatsApp 33 1616 0675
      </p>
      <p className={s.para}>Para</p>
      <p className={s.nombre}>{p.cliente}</p>
      <p className={s.direccion}>
        {p.calle}
        <br />
        Col. {p.colonia}, C.P. {p.cp}
        <br />
        {p.ciudad}, {p.estadoEnvio}
        {p.referencias && (
          <>
            <br />
            Referencias: {p.referencias}
          </>
        )}
      </p>
      <p>Tel. {telefono(p.telefono)}</p>
      <p className={s.pie}>
        <span className={s.mono}>{p.folio}</span>
        <span>{p.piezas === 1 ? '1 pieza' : `${p.piezas} piezas`}</span>
        <span>
          {p.paqueteria || habitual || 'Paquetería: ____________'} {p.guia ? `Guía ${p.guia}` : ''}
        </span>
      </p>
    </section>
  )
}
