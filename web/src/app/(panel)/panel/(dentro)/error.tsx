'use client'
import { Planta } from '@/panel/piezas'

export default function Fallo({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="vacio" role="alert">
      <Planta />
      <h1>Esta pantalla no cargó</h1>
      <p>Puede ser la conexión o que el servidor esté reiniciando. Tus pedidos están guardados.</p>
      <button type="button" className="b principal" onClick={() => { reset(); location.reload() }}>
        Volver a intentar
      </button>
    </div>
  )
}
