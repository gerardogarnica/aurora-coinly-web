import { parseDay, toDay } from '@/shared/lib/dates'

/** The day of a month, or its last day if the month is shorter. `month` can be out of 0-11. */
function dayOf(year: number, month: number, day: number): string {
  const lastDay = new Date(year, month + 1, 0).getDate()
  return toDay(new Date(year, month, Math.min(day, lastDay)))
}

export interface Statement {
  /** Purchases from this day on go to the next statement. */
  cutoff: string
  payment: string
}

/**
 * The statement that already closed and the one still open. It mirrors `BillingCycle.cs`: a
 * purchase on the cutoff day belongs to the next statement, and one that closes after the payment
 * day is paid the following month.
 */
export function getStatements(cutoffDay: number, paymentDay: number, today: string): [Statement, Statement] {
  const date = parseDay(today)
  const [year, month] = [date.getFullYear(), date.getMonth()]
  const closedThisMonth = today >= dayOf(year, month, cutoffDay)

  const statementOf = (cutoffMonth: number): Statement => ({
    cutoff: dayOf(year, cutoffMonth, cutoffDay),
    payment: dayOf(year, cutoffDay > paymentDay ? cutoffMonth + 1 : cutoffMonth, paymentDay),
  })

  const lastCutoffMonth = closedThisMonth ? month : month - 1
  return [statementOf(lastCutoffMonth), statementOf(lastCutoffMonth + 1)]
}

/** When a purchase made with a credit method has to be paid. */
export function getPaymentDay(
  method: { statementCutoffDay: number | null; suggestedPaymentDay: number | null },
  purchaseDay: string,
): string {
  return getStatements(method.statementCutoffDay ?? 1, method.suggestedPaymentDay ?? 1, purchaseDay)[1].payment
}

/** Where each day goes on a line, in percent: to scale, but never so close that labels collide. */
export function placeDays(days: string[], minGap = 15): number[] {
  const times = days.map((day) => parseDay(day).getTime())
  const [first, last] = [Math.min(...times), Math.max(...times)]
  const order = times.map((_, index) => index).sort((a, b) => times[a] - times[b])

  const places: number[] = []
  order.forEach((index, position) => {
    const toScale = last === first ? 0 : ((times[index] - first) / (last - first)) * 100
    places[index] = position === 0 ? toScale : Math.max(toScale, places[order[position - 1]] + minGap)
  })
  // The gaps may have pushed the last ones past the end: bring them back, keeping the gaps.
  for (let position = order.length - 1, limit = 100; position >= 0; position--, limit -= minGap) {
    places[order[position]] = Math.min(places[order[position]], limit)
  }
  return places
}
