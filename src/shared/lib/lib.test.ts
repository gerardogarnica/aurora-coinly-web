import { afterEach, describe, expect, it, vi } from 'vitest'
import { getBarParts } from './bar-parts'
import { contrastWithInk, toCoinColor } from './coin-color'
import {
  formatDay,
  formatFullDay,
  formatMonth,
  formatShortDay,
  formatWeekday,
  monthRange,
  monthsBetween,
  toDay,
  today,
} from './dates'
import { formatMoney, parseMoney } from './money'
import { buildLoginPath, getSafeReturnTo } from './return-to'
import { nameSchema } from './name-schema'

describe('formatMoney', () => {
  it.each([
    [1384.75, '1,384.75'],
    [420, '420.00'],
    [0, '0.00'],
    [-1234.5, '−1,234.50'],
    [-0.001, '0.00'],
  ])('formats %d as %s', (amount, text) => {
    expect(formatMoney(amount)).toBe(text)
  })
})

describe('parseMoney', () => {
  it.each([
    ['50', 50],
    ['12.5', 12.5],
    ['.5', 0.5],
    ['12,5', 12.5],
    ['12,50', 12.5],
    ['1,250', 1250],
    ['1,299.60', 1299.6],
    ['$ 1,299.60', 1299.6],
  ])('reads %s as %d', (text, amount) => {
    expect(parseMoney(text)).toBe(amount)
  })

  it.each(['', '.', '-5', 'abc', '1.234', '12,3456', '1.299,60'])('refuses %j', (text) => {
    expect(parseMoney(text)).toBeNull()
  })
})

describe('dates', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  // vitest.config.ts sets Ecuador's time zone. If it didn't apply, the tests below would pass for
  // the wrong reason.
  it('runs five hours behind UTC', () => {
    expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(300)
  })

  it('shows a day as itself, not as the previous one', () => {
    expect(formatDay('2027-01-05')).toBe('5 de enero')
    expect(formatFullDay('2027-01-05')).toBe('5 de enero de 2027')
    expect(formatWeekday('2026-12-27')).toBe('Domingo 27')
  })

  it('knows the first and the last day of a month', () => {
    expect(monthRange('2026-12')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(monthRange('2028-02')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
  })

  it('lists months backwards, also across a year', () => {
    expect(monthsBetween('2026-11', '2027-01')).toEqual(['2027-01', '2026-12', '2026-11'])
    expect(monthsBetween('2027-02', '2027-01')).toEqual([])
  })

  it('names a month, with the year only when it is another one', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2027, 0, 3))

    expect(formatMonth('2027-01')).toBe('Enero')
    expect(formatMonth('2026-12')).toBe('Diciembre de 2026')
    expect(formatShortDay('2027-01-05')).toBe('5 ene')
  })

  it('is still today late in the evening', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 28, 23, 30))

    expect(new Date().toISOString()).toContain('2026-12-29')
    expect(today()).toBe('2026-12-28')
    expect(toDay(new Date(2026, 0, 3))).toBe('2026-01-03')
  })
})

describe('toCoinColor', () => {
  it.each(['#000000', '#0c2b2c', '#6366F1', '#8B5CF6', '#A16207', '#16A34A', '#ffffff'])('keeps ink readable on %s', (color) => {
    expect(contrastWithInk(toCoinColor(color))).toBeGreaterThanOrEqual(4.5)
  })

  it('leaves alone a color that is already light enough', () => {
    expect(toCoinColor('#ffd766')).toBe('#ffd766')
  })

  it('has an answer for what is not a hex color', () => {
    expect(toCoinColor('red')).toBe('#e3efeb')
  })
})

describe('getBarParts', () => {
  it('fills up to the maximum', () => {
    expect(getBarParts(25, 100)).toEqual({ used: 25, over: 0 })
    expect(getBarParts(100, 100)).toEqual({ used: 100, over: 0 })
  })

  it('splits the bar when it goes over', () => {
    expect(getBarParts(125, 100)).toEqual({ used: 80, over: 20 })
  })

  it('survives a maximum of zero and a negative value', () => {
    expect(getBarParts(10, 0)).toEqual({ used: 0, over: 100 })
    expect(getBarParts(0, 0)).toEqual({ used: 0, over: 0 })
    expect(getBarParts(-5, 100)).toEqual({ used: 0, over: 0 })
  })
})

describe('returnTo', () => {
  it('remembers where the person was', () => {
    expect(buildLoginPath('/cuentas/1?mes=12')).toBe('/acceso?returnTo=%2Fcuentas%2F1%3Fmes%3D12')
    expect(buildLoginPath('/inicio')).toBe('/acceso')
    expect(getSafeReturnTo('/cuentas/1?mes=12')).toBe('/cuentas/1?mes=12')
  })

  it.each(['//evil.com', '/\\evil.com', 'https://evil.com', '/\t/evil.com', '/acceso', null])('refuses %j', (raw) => {
    expect(getSafeReturnTo(raw)).toBeNull()
  })
})

describe('nameSchema', () => {
  it('asks for the three letters the API needs, without counting the spaces around', () => {
    const problem = (name: string) => nameSchema.safeParse(name).error?.issues[0].message
    expect(problem('  ')).toBe('Escribe un nombre')
    expect(problem(' Té ')).toBe('Usa al menos 3 letras')
    expect(problem(' Pan ')).toBeUndefined()
  })
})
