/** Qué ve cada equipo en la portada: imágenes o 3D (src/patio/modo.js). */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apunta, modo } from '../../src/patio/modo.js'

const DIA = 864e5
let guardado: Map<string, string>
const equipo = (celular: boolean, red: object | undefined = {}, deviceMemory?: number, quieto = false) => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduced-motion') ? quieto : celular }))
  vi.stubGlobal('navigator', { connection: red, deviceMemory })
}
beforeEach(() => {
  guardado = new Map()
  vi.useRealTimers()
  vi.stubGlobal('localStorage', { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => guardado.set(k, v) })
  equipo(true)
})

describe('modo de la portada', () => {
  it('computadora: 3D sin prueba, aunque haya algo guardado', () => {
    equipo(false)
    apunta('a', 'no')
    expect(modo('a')).toEqual({ celular: false, abre: true, prueba: false, nivel: 0, forzado: false })
  })
  it('celular nuevo: primero la prueba', () => {
    expect(modo('a')).toMatchObject({ celular: true, abre: true, prueba: true, forzado: false })
  })
  it('recuerda si pasó, si quedó reducido o si no pudo', () => {
    apunta('a', 'si', 17)
    expect(modo('a')).toMatchObject({ abre: true, prueba: false, nivel: 0 })
    apunta('a', '1')
    expect(modo('a')).toMatchObject({ abre: true, prueba: false, nivel: 1 })
    apunta('a', 'no')
    expect(modo('a')).toMatchObject({ abre: false, prueba: false })
    expect(JSON.parse(guardado.get('sumar-3d')!).p).toBe(17)
  })
  it('repite la prueba a los 7 días y al cambiar la escena', () => {
    apunta('a', 'no')
    expect(modo('b')).toMatchObject({ abre: true, prueba: true })
    vi.useFakeTimers({ now: Date.now() + 6.9 * DIA })
    expect(modo('a').abre).toBe(false)
    vi.setSystemTime(Date.now() + 0.2 * DIA)
    expect(modo('a')).toMatchObject({ abre: true, prueba: true })
  })
  it('lo elegido con el botón manda', () => {
    apunta('a', 'no')
    guardado.set('sumar-vista', '3d')
    expect(modo('a')).toMatchObject({ abre: true, prueba: false, forzado: true })
    apunta('a', 'si')
    guardado.set('sumar-vista', 'ligero')
    expect(modo('a').abre).toBe(false)
  })
  it.each([
    ['ahorro de datos', { saveData: true }, undefined, false],
    ['3G', { effectiveType: '3g', downlink: 1.6 }, 4, false],
    ['4G lenta', { effectiveType: '4g', downlink: 1.2 }, 4, false],
    ['poca memoria', { effectiveType: '4g', downlink: 10 }, 2, false],
    ['movimiento reducido', undefined, undefined, true],
  ])('con %s se queda en imágenes, aunque antes pasara, salvo que pidan el 3D', (_, red, memoria, quieto) => {
    apunta('a', 'si')
    equipo(true, red, memoria, quieto)
    expect(modo('a').abre).toBe(false)
    guardado.set('sumar-vista', '3d')
    expect(modo('a').abre).toBe(true)
  })
  it('la suposición más baja de un navegador recién abierto (1.45 Mb/s) no cuenta como conexión lenta', () => {
    equipo(true, { effectiveType: '4g', downlink: 1.45 }, 4, false)
    expect(modo('a').prueba).toBe(true)
  })
  it('un iPhone no dice red ni memoria: decide la prueba', () => {
    equipo(true, undefined)
    expect(modo('a')).toMatchObject({ abre: true, prueba: true })
  })
  it('sin almacenamiento o con basura guardada no falla', () => {
    guardado.set('sumar-3d', '{roto')
    expect(modo('a').prueba).toBe(true)
    vi.stubGlobal('localStorage', undefined)
    expect(modo('a').prueba).toBe(true)
    expect(() => apunta('a', 'si')).not.toThrow()
  })
})
