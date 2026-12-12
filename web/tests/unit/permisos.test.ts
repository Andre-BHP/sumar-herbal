/** des-002: los permisos se revisan en el servidor; un rol no puede lo que no le toca. */
import { describe, expect, it } from 'vitest'
import { esPersonal, puede, puedeCambiarEstado, tablaPermisos } from '@/payload/permisos'
import { limitar } from '@/servicios/limite'
import { seguro } from '@/servicios/exportar'

describe('matriz de permisos', () => {
  it('ventas no toca productos ni bitácora; almacén no ve pagos ni cupones', () => {
    expect(puede('ventas', 'productos', 'editar')).toBe(false)
    expect(puede('ventas', 'bitacora', 'leer')).toBe(false)
    expect(puede('almacen', 'pagos', 'leer')).toBe(false)
    expect(puede('almacen', 'cupones', 'leer')).toBe(false)
    expect(puede('almacen', 'productos', 'editar')).toBe(true)
    expect(puede('ventas', 'cupones', 'crear')).toBe(true)
  })

  it('un cliente, un rol inventado o nadie no pueden nada del panel', () => {
    for (const rol of ['cliente', 'superadmin', undefined, null, '']) {
      expect(tablaPermisos().some((p) => puede(rol, p.recurso, p.accion))).toBe(false)
      expect(esPersonal(rol)).toBe(false)
    }
  })

  it('solo administración exporta clientes y maneja al personal', () => {
    expect(puede('admin', 'clientes', 'exportar')).toBe(true)
    expect(puede('ventas', 'clientes', 'exportar')).toBe(false)
    expect(puede('ventas', 'personal', 'editar')).toBe(false)
  })

  it('almacén prepara, envía y entrega, pero no cancela ni reembolsa', () => {
    expect(['preparando', 'enviado', 'entregado'].every((e) => puedeCambiarEstado('almacen', e as never))).toBe(true)
    expect(puedeCambiarEstado('almacen', 'cancelado')).toBe(false)
    expect(puedeCambiarEstado('almacen', 'reembolsado')).toBe(false)
    expect(puedeCambiarEstado('ventas', 'reembolsado')).toBe(true)
    expect(puedeCambiarEstado('cliente', 'cancelado')).toBe(false)
  })
})

describe('límite de peticiones', () => {
  const req = (ip: string) => new Request('http://x', { headers: { 'x-forwarded-for': ip } })
  it('corta al pasar el máximo y se reinicia con la ventana', () => {
    const antes = process.env.APP_ENTORNO
    process.env.APP_ENTORNO = 'desarrollo'
    try {
      for (let i = 0; i < 3; i++) limitar(req('1.1.1.1'), 'prueba', 3, 1000, 0)
      expect(() => limitar(req('1.1.1.1'), 'prueba', 3, 1000, 10)).toThrow(/Demasiados/)
      expect(() => limitar(req('2.2.2.2'), 'prueba', 3, 1000, 10)).not.toThrow()
      expect(() => limitar(req('1.1.1.1'), 'prueba', 3, 1000, 1001)).not.toThrow()
      // Solo revisar no cuenta: la espera del pago no gasta intentos.
      for (let i = 0; i < 10; i++) limitar(req('3.3.3.3'), 'fallos', 2, 1000, 0, true)
      limitar(req('3.3.3.3'), 'fallos', 2, 1000, 0)
      limitar(req('3.3.3.3'), 'fallos', 2, 1000, 0)
      expect(() => limitar(req('3.3.3.3'), 'fallos', 2, 1000, 5, true)).toThrow(/Demasiados/)
    } finally {
      process.env.APP_ENTORNO = antes
    }
  })
})

describe('Excel seguro', () => {
  it('neutraliza fórmulas y deja pasar números', () => {
    expect(seguro('=1+1')).toBe(`'=1+1`)
    expect(seguro('@SUM(A1)')).toBe(`'@SUM(A1)`)
    expect(seguro('-2')).toBe(`'-2`)
    expect(seguro('Rosa')).toBe('Rosa')
    expect(seguro(5)).toBe(5)
  })
})
