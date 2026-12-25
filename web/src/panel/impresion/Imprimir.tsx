'use client'
import s from './impresion.module.css'

export function Imprimir() {
  return (
    <div className={s.barra}>
      <button type="button" className={s.boton} onClick={() => window.print()}>
        Imprimir
      </button>
    </div>
  )
}
