import { expect, it } from 'vitest'
import { pesos } from '@/tienda/datos'

it('pesos escribe lo mismo que Intl en es-MX', () => {
  const intl = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0, maximumFractionDigits: 2 })
  for (const c of [0, 1, 5, 10, 50, 99, 100, 101, 150, 9500, 20000, 35050, 99999, 100000, 123456, 123450, 100000000, 123456789, -1, -100, -123450])
    expect(pesos(c)).toBe(intl.format(c / 100))
  for (let c = 0; c < 300000; c += 37) expect(pesos(c)).toBe(intl.format(c / 100))
  expect(pesos(null)).toBe('')
  expect(pesos(undefined)).toBe('')
})
