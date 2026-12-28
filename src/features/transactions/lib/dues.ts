import type { Transaction } from '../services/transactions.service'

export interface Due {
  day: string
  transactions: Transaction[]
}

/** What a credit method owes, by payment date, the first one to pay first. */
export function groupByDue(pending: Transaction[], methodId: string): Due[] {
  const byDay = new Map<string, Transaction[]>()
  for (const transaction of pending) {
    if (transaction.paymentMethod?.paymentMethodId !== methodId) continue
    const day = byDay.get(transaction.maxPaymentDate)
    if (day) day.push(transaction)
    else byDay.set(transaction.maxPaymentDate, [transaction])
  }
  return [...byDay]
    .map(([day, transactions]) => ({ day, transactions }))
    .sort((a, b) => a.day.localeCompare(b.day))
}
