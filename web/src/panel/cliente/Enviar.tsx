'use client'
import { useId, useRef, useState } from 'react'
import type { FilaPedido } from '../tipos'
import { useVivo } from './Vivo'

const PAQUETERIAS = ['Estafeta', 'DHL', 'FedEx', 'Paquetexpress', 'Redpack', 'J&T Express', 'Correos de México']

/** Paquetería y guía. El botón dice qué falta; si se toca así, lleva al campo que falta. */
export function Enviar({ p, habitual, enfoca }: { p: FilaPedido; habitual: string; enfoca?: boolean }) {
  const { cambiar } = useVivo()
  const id = useId()
  const lista = habitual && !PAQUETERIAS.includes(habitual) ? [habitual, ...PAQUETERIAS] : PAQUETERIAS
  const inicial = p.paqueteria || habitual
  const [paq, setPaq] = useState(inicial && !lista.includes(inicial) ? 'otra' : inicial)
  const [otra, setOtra] = useState(inicial && !lista.includes(inicial) ? inicial : '')
  const [guia, setGuia] = useState(p.guia)
  const cPaq = useRef<HTMLSelectElement>(null)
  const cOtra = useRef<HTMLInputElement>(null)
  const cGuia = useRef<HTMLInputElement>(null)
  const nombre = (paq === 'otra' ? otra : paq).trim()
  const falta = !nombre ? 'Falta la paquetería' : !guia.trim() ? 'Falta el número de guía' : ''
  return (
    <form
      className="enviar"
      onSubmit={(e) => {
        e.preventDefault()
        if (!nombre) return (paq === 'otra' ? cOtra : cPaq).current?.focus()
        if (!guia.trim()) return cGuia.current?.focus()
        cambiar([p], 'enviado', { paqueteria: nombre, guia: guia.trim() })
      }}
    >
      <label className="campo">
        <span>Paquetería</span>
        <select ref={cPaq} value={paq} onChange={(e) => setPaq(e.target.value)}>
          <option value="">Elige una</option>
          {lista.map((x) => (
            <option key={x}>{x}</option>
          ))}
          <option value="otra">Otra</option>
        </select>
      </label>
      {paq === 'otra' && (
        <label className="campo">
          <span>¿Cuál?</span>
          <input ref={cOtra} value={otra} maxLength={60} onChange={(e) => setOtra(e.target.value)} />
        </label>
      )}
      <label className="campo ancha">
        <span>Número de guía</span>
        <input ref={cGuia} value={guia} maxLength={80} autoComplete="off" autoCapitalize="characters" spellCheck={false} autoFocus={enfoca} onChange={(e) => setGuia(e.target.value)} />
      </label>
      <button className="b principal" data-falta={!!falta || undefined} aria-describedby={`${id}-nota`}>
        {falta || 'Marcar como enviado'}
      </button>
      <p className="nota" id={`${id}-nota`}>
        Al marcarlo, {p.cliente.split(' ')[0]} recibe un correo con la guía.
      </p>
    </form>
  )
}
