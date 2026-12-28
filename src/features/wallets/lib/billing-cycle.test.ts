import { describe, expect, it } from 'vitest'
import { getStatements, placeDays } from './billing-cycle'

describe('getStatements', () => {
  it('pays the month after when the cutoff comes later than the payment day', () => {
    expect(getStatements(20, 5, '2026-12-28')).toEqual([
      { cutoff: '2026-12-20', payment: '2027-01-05' },
      { cutoff: '2027-01-20', payment: '2027-02-05' },
    ])
  })

  it('pays the same month when the payment day comes later', () => {
    expect(getStatements(5, 20, '2026-12-28')).toEqual([
      { cutoff: '2026-12-05', payment: '2026-12-20' },
      { cutoff: '2027-01-05', payment: '2027-01-20' },
    ])
  })

  it('closes on the cutoff day itself, not the day after', () => {
    expect(getStatements(20, 5, '2026-12-19')[0].cutoff).toBe('2026-11-20')
    expect(getStatements(20, 5, '2026-12-20')[0].cutoff).toBe('2026-12-20')
  })

  it('uses the last day of a shorter month', () => {
    expect(getStatements(31, 30, '2027-02-10')).toEqual([
      { cutoff: '2027-01-31', payment: '2027-02-28' },
      { cutoff: '2027-02-28', payment: '2027-03-30' },
    ])
  })
})

describe('placeDays', () => {
  it('goes from one end to the other, in the order given', () => {
    const places = placeDays(['2027-01-01', '2027-01-31', '2027-01-16'])
    expect(places).toEqual([0, 100, 50])
  })

  it('keeps days in a row apart without leaving the line', () => {
    const places = placeDays(['2027-01-01', '2027-01-02', '2027-01-30', '2027-01-31', '2027-01-31'])
    places.slice(1).forEach((place, index) => expect(place - places[index]).toBeGreaterThanOrEqual(15))
    expect(Math.min(...places)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...places)).toBeLessThanOrEqual(100)
  })
})
