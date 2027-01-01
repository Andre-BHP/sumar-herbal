import { pesos } from '@/tienda/datos'

/** Cuánto falta para el envío gratis, con la regla de la tienda: la franja se revela hasta donde vas. */
export function FaltaEnvio({ llevas, desde }: { llevas: number; desde: number | null }) {
  if (!desde) return null
  const falta = desde - llevas
  return (
    <div className="falta-envio">
      <p className="n">{falta > 0 ? `Te faltan ${pesos(falta)} para el envío gratis` : 'Tu envío es gratis'}</p>
      <div className="regla" aria-hidden="true"><i style={{ inlineSize: `${Math.min(100, Math.max(2, (llevas / desde) * 100))}%` }} /></div>
      {falta > 0 && <p className="marcas" aria-hidden="true"><span>{pesos(llevas)}</span><span>{pesos(desde)}</span></p>}
    </div>
  )
}
