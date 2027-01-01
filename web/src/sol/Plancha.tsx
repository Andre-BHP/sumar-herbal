/** Una hoja de pigmento a todo lo ancho con la planta de un producto. El color y la letra de encima salen de hojas.json. */
import type { CSSProperties } from 'react'
import { pub } from '@/tienda/ruta'
import HOJAS from './hojas.json'

export function Plancha({ hoja }: { hoja: string }) {
  const h = hoja in HOJAS ? hoja : 'aromazen-lavanda-cbd', u = (k: string) => `url("${pub(`/img/sol2/h/${h}-${k}.webp`)}")`
  return <i className="pigmento" aria-hidden="true" style={{ '--c': (HOJAS as unknown as Record<string, [string, string]>)[h][0], '--hm': u('m'), '--he': u('e') } as CSSProperties} />
}
