'use client'
/**
 * El patio armado en el navegador con los mismos datos que en el servidor: así el HTML del patio (unos 100 KB)
 * no viaja dos veces (en la página y otra vez en la carga de React). El servidor lo pinta igual y React no lo toca.
 */
import { useMemo } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import { Patio } from './Patio'
import { armarPatio, type ProductoPatio } from './plantilla'

export function PatioCuerpo({ lista }: { lista: ProductoPatio[] }) {
  const { html, datos } = useMemo(() => armarPatio(lista as ProductoVista[]), [lista])
  return (
    <Patio datos={datos}>
      <div className="patio" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
      <div className="oculto" role="status" data-voz />
    </Patio>
  )
}
