/**
 * The API's dates are bare `YYYY-MM-DD` days. `new Date('2026-12-28')` reads them as UTC midnight,
 * which in Ecuador is still the 27th, so they are always split by hand here.
 */
export function parseDay(day: string): Date {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date)
}

/** Never `toISOString()`: after 19:00 in Ecuador it gives tomorrow. */
export function toDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, '0')}`
}

export function today(): string {
  return toDay(new Date())
}

const LOCALE = 'es-EC'

/** `2027-01-05` → `5 de enero`. */
export function formatDay(day: string): string {
  return parseDay(day).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' })
}

/** `2027-01-05` → `5 de enero de 2027`. */
export function formatFullDay(day: string): string {
  return parseDay(day).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })
}

/** `2026-12-27` → `Domingo 27`. */
export function formatWeekday(day: string): string {
  const date = parseDay(day)
  const weekday = date.toLocaleDateString(LOCALE, { weekday: 'long' })
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${date.getDate()}`
}
