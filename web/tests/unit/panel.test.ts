/** Textos y cuentas del panel: lo que lee una persona no debe salir raro en los bordes. */
import { describe, expect, it } from 'vitest'
import { compara, enlaceWhats, fecha, frase, hace, resumenArticulos, telefono, titular } from '@/panel/formato'
import { barras, tope } from '@/panel/serie'

const N = (s: string) => s.replaceAll('\u00a0', ' ')
const AHORA = '2026-12-22T19:37:00Z' // 1:37 p. m. en Guadalajara

describe('textos del panel', () => {
  it('la fecha va en hora de Guadalajara y se lee completa', () => {
    expect(N(fecha(AHORA))).toBe('22 dic 2026, 1:37 p. m.')
    expect(N(fecha('2026-12-23T05:59:00Z'))).toBe('22 dic 2026, 11:59 p. m.')
    expect(N(fecha('2026-12-22T06:05:00Z'))).toBe('22 dic 2026, 12:05 a. m.')
  })
  it('hace cuánto', () => {
    expect(hace('2026-12-22T19:36:40Z', AHORA)).toBe('hace un momento')
    expect(hace('2026-12-22T17:30:00Z', AHORA)).toBe('hace 2 horas')
    expect(hace('2026-12-20T17:30:00Z', AHORA)).toBe('hace 2 días')
  })
  it('el título contesta y concuerda', () => {
    expect(titular(12, 3)).toBe('Tienes 12 pedidos por preparar y 3 por enviar')
    expect(titular(1, 0)).toBe('Tienes 1 pedido por preparar')
    expect(titular(0, 0)).toBe('Todo está al día')
  })
  it('compara sin dividir entre cero', () => {
    expect(N(compara(0, 0, 'ayer'))).not.toMatch(/NaN|Infinity/)
    expect(N(compara(500, 0, 'ayer'))).not.toMatch(/NaN|Infinity/)
    expect(N(compara(12400, 10000, 'los 7 anteriores'))).toContain('24')
  })
  it('teléfonos y WhatsApp', () => {
    expect(telefono('3316160675')).toBe('33 1616 0675')
    expect(telefono('+52 1 664 123 4567')).toBe('664 123 4567')
    expect(enlaceWhats('33 1616 0675', 'Rosa Díaz', 'SH-1')).toMatch(/^https:\/\/wa\.me\/523316160675\?text=Hola%20Rosa/)
  })
  it('resume lo que lleva y cuenta los movimientos como frases', () => {
    expect(resumenArticulos([1, 2, 3].map((n) => ({ nombre: `P${n}`, cantidad: n })))).toBe('1 P1, 2 P2 y 1 más')
    expect(frase({ accion: 'cambiar_estado', coleccion: 'pedidos', resumen: 'pedido SH-1: preparando → enviado', cambios: { estado: ['preparando', 'enviado'] } })).toBe('pasó el pedido SH-1 a Enviado')
    expect(frase({ accion: 'editar', coleccion: 'productos', resumen: 'Editó Relax', cambios: { precio: [1, 2], stock: [3, 4] } })).toBe('cambió el precio y las existencias de Relax')
  })
})

describe('gráfica de ventas', () => {
  const dias = Array.from({ length: 91 }, (_, i) => ({ dia: new Date(Date.UTC(2026, 8, 24 + i)).toISOString().slice(0, 10), centavos: i * 100, pedidos: 1 }))
  it('7 y 30 por día, 90 por semana, sin perder ventas', () => {
    expect(barras(dias, 7)).toHaveLength(7)
    expect(barras(dias, 30)).toHaveLength(30)
    const s = barras(dias, 90)
    expect(s).toHaveLength(13)
    expect(s.reduce((a, b) => a + b.pedidos, 0)).toBe(91)
    expect(s.at(-1)!.hasta).toBe(dias.at(-1)!.dia)
  })
  it('el eje termina en un número redondo y nunca se queda corto', () => {
    for (const v of [0, 1, 9900, 10000, 10001, 249900, 260000, 999999, 12345678]) expect(tope(v)).toBeGreaterThanOrEqual(v)
    expect(tope(480000)).toBe(500000)
  })
})
