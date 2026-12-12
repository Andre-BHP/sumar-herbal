'use client'
/** Enlaces para imprimir el comprobante y la etiqueta de envío del pedido abierto en el panel. */
import { useDocumentInfo } from '@payloadcms/ui'

const estilo: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 44,
  padding: '0 18px',
  borderRadius: 'var(--style-radius-s)',
  border: '1px solid var(--theme-elevation-300)',
  color: 'var(--theme-text)',
  textDecoration: 'none',
  fontWeight: 600,
}

export function BotonesPedido() {
  const { id } = useDocumentInfo()
  if (!id) return null
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '8px 0 24px' }}>
      <a style={estilo} href={`/panel/pedido/${id}?doc=comprobante`} target="_blank" rel="noopener">
        Imprimir comprobante
      </a>
      <a style={estilo} href={`/panel/pedido/${id}?doc=guia`} target="_blank" rel="noopener">
        Imprimir etiqueta de envío
      </a>
    </div>
  )
}
