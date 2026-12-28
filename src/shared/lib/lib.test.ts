import { afterEach, describe, expect, it, vi } from 'vitest'
import { getBarParts } from './bar-parts'
import { contrastWithInk, toCoinColor } from './coin-color'
import { formatDay, formatFullDay, formatWeekday, toDay, today } from './dates'
import { formatMoney } from './money'
import { buildLoginPath, getSafeReturnTo } from './return-to'

describe('formatMoney', () => {
  it.each([
    [1384.75, '1,384.75'],
    [420, '420.00'],
    [0, '0.00'],
    [-1234.5, '-1,234.50'],
    [-0.001, '0.00'],
  ])('formats %d as %s', (amount, text) => {
    expect(formatMoney(amount)).toBe(text)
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

  it('is still today late in the evening', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 28, 23, 30))

    expect(new Date().toISOString()).toContain('2026-12-29')
    expect(today()).toBe('2026-12-28')
    expect(toDay(new Date(2026, 0, 3))).toBe('2026-01-03')
  })
})

describe('toCoinColor', () => {
  it.each(['#000000', '#0c2b2c', '#6366F1', '#22C55E', '#64748B', '#ffffff'])('keeps ink readable on %s', (color) => {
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
