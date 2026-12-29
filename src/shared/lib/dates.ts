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

/** `2026-12-26` → `Sáb 26`. */
export function formatShortWeekday(day: string): string {
  const date = parseDay(day)
  const weekday = date.toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', '')
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${date.getDate()}`
}

/** `2026-12-27` → `Domingo 27`. */
export function formatWeekday(day: string): string {
  const date = parseDay(day)
  const weekday = date.toLocaleDateString(LOCALE, { weekday: 'long' })
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${date.getDate()}`
}

/** A month as the first seven letters of its days: `2026-12`. */
export function toMonth(day: string): string {
  return day.slice(0, 7)
}

/** `2026-12` → the first and the last day of December. */
export function monthRange(month: string): { from: string; to: string } {
  const [year, number] = month.split('-').map(Number)
  return { from: `${month}-01`, to: toDay(new Date(year, number, 0)) }
}

/** `addMonths('2026-12', 1)` → `2027-01`. */
export function addMonths(month: string, months: number): string {
  const [year, number] = month.split('-').map(Number)
  return toMonth(toDay(new Date(year, number - 1 + months, 1)))
}

/** `2026-12` → `Diciembre`. */
export function formatMonthName(month: string): string {
  const name = parseDay(`${month}-01`).toLocaleDateString(LOCALE, { month: 'long' })
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`
}

/** `2026-12` → `Diciembre`, with the year when it isn't the current one. */
export function formatMonth(month: string): string {
  const isThisYear = month.startsWith(today().slice(0, 4))
  return `${formatMonthName(month)}${isThisYear ? '' : ` de ${month.slice(0, 4)}`}`
}

/** The months from `first` to `last`, the latest one first. */
export function monthsBetween(first: string, last: string): string[] {
  const months: string[] = []
  const [year, number] = last.split('-').map(Number)
  for (let back = 0; ; back++) {
    const month = toMonth(toDay(new Date(year, number - 1 - back, 1)))
    if (month < first) return months
    months.push(month)
  }
}

export function addDays(day: string, days: number): string {
  const date = parseDay(day)
  date.setDate(date.getDate() + days)
  return toDay(date)
}

export function dayBefore(day: string): string {
  return addDays(day, -1)
}

/** `Hoy, 28 de diciembre`, `5 de enero` or, when the year isn't obvious, `5 de enero de 2025`. */
export function describeDay(day: string): string {
  const now = today()
  if (day === now) return `Hoy, ${formatDay(day)}`
  const isFar = day < addDays(now, -300) || day > addDays(now, 300)
  return isFar ? formatFullDay(day) : formatDay(day)
}

/** `2027-01-05` → `5 ene`. */
export function formatShortDay(day: string): string {
  const date = parseDay(day)
  return `${date.getDate()} ${date.toLocaleDateString(LOCALE, { month: 'short' }).replace('.', '')}`
}
