/** Textos y cuentas del panel: lo que lee una persona no debe salir raro en los bordes. */
import { describe, expect, it } from 'vitest'
import { cifra, comoVa, enCampo, PROMETE, queDa } from '@/panel/campos'
import { compara, enlaceWhats, fecha, frase, hace, resumenArticulos, tarde, telefono, titular, detalles } from '@/panel/formato'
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
    expect(tarde('2026-12-20T17:30:00Z', AHORA)).toBe(false)
    expect(tarde('2026-12-19T23:30:00Z', AHORA)).toBe(true)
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

describe('al escribir una ficha', () => {
  it('entiende el precio como lo escribe una persona', () => {
    expect(['1250', '$1,250', ' 1250.50 ', '1,250.5'].map((t) => cifra(t))).toEqual([1250, 1250, 1250.5, 1250.5])
    expect(['', 'gratis', '-5', '1.234', '1e5'].map((t) => cifra(t))).toEqual([null, null, null, null, null])
    expect(cifra('12.5', true)).toBeNull()
    expect([enCampo(180), enCampo(180.5)]).toEqual(['180', '180.50'])
  })
  it('aconseja no prometer que cura, sin confundir otras palabras', () => {
    for (const t of ['Cura la gripa', 'Es un remedio', 'ayuda y alivia', 'Previene resfriados']) expect(PROMETE.test(t)).toBe(true)
    for (const t of ['Apoya tu descanso', 'Curaduría de hierbas', 'Una rutina sanadora', 'Acompaña tu mañana']) expect(PROMETE.test(t)).toBe(false)
  })
})

describe('cupones y bitácora', () => {
  const c = { id: 1, codigo: 'HOLA', tipo: 'porcentaje' as const, valor: 10, minimo: 500, usosMaximos: 2, usosPorCliente: 1, desde: '', hasta: '', usos: 0, activo: true, nota: '', descontadoCentavos: 0 }
  it('dice qué da y si sirve hoy', () => {
    expect(N(queDa(c))).toBe('Descuenta 10 % en compras desde $500, una vez por cliente.')
    expect(N(queDa({ ...c, tipo: 'envio_gratis', minimo: 0, usosPorCliente: 3 }))).toBe('El envío sale gratis en cualquier compra, 3 veces por cliente.')
    expect(comoVa(c, AHORA)).toEqual({ sirve: true, texto: 'Sin fecha final' })
    expect(comoVa({ ...c, activo: false }, AHORA).texto).toBe('Apagado')
    expect(comoVa({ ...c, usos: 2 }, AHORA).texto).toBe('Ya se usó todas las veces')
    expect(N(comoVa({ ...c, hasta: '2026-12-22T05:59:59Z' }, AHORA).texto)).toBe('Terminó el 21 dic 2026')
    expect(N(comoVa({ ...c, desde: '2026-12-24T06:00:00Z' }, AHORA).texto)).toBe('Empieza el 24 dic 2026')
  })
  it('enseña lo que cambió con palabras, sin campos internos', () => {
    expect(detalles({ cambios: { precio: [200, 220.5], activo: [true, false], estado: ['pagado', 'enviado'], slug: ['a', 'b'], ingredientes: ['Azahar', ''] } }).map((f) => f.map(N))).toEqual([
      ['Precio', '$200', '$220.50'], ['Encendido', 'Sí', 'No'], ['Estado', 'Por preparar', 'Enviado'], ['Ingredientes', 'Azahar', 'Vacío'],
    ])
    expect(detalles({ cambios: null })).toEqual([])
  })
})

describe('la comparación de ventas en palabras', () => {
  it('se lee como se dice', () => {
    expect(compara(350, 100, 'el viernes pasado a esta hora')).toBe('3.5 veces lo del viernes pasado a esta hora')
    expect(compara(200, 100, 'los 7 anteriores')).toBe('2 veces lo de los 7 anteriores')
    expect(compara(80, 100, 'el mes pasado a esta fecha')).toBe('20 % menos que el mes pasado a esta fecha')
    expect(compara(80, 0, 'el mes pasado a esta fecha')).toBe('Sin ventas el mes pasado a esta fecha')
  })
})
