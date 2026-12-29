import type { Transaction } from '../services/transactions.service'

export interface TransactionGroups {
  /** What hasn't happened yet, the most urgent first. */
  planned: Transaction[]
  /** The rest by day, the latest first. */
  days: { day: string; transactions: Transaction[] }[]
}

/** The API sends the oldest first. */
export function groupTransactions(transactions: Transaction[]): TransactionGroups {
  const planned = transactions
    .filter((transaction) => transaction.status === 'Planned')
    .toSorted((a, b) => a.transactionDate.localeCompare(b.transactionDate))

  const byDay = new Map<string, Transaction[]>()
  for (const transaction of transactions.toReversed()) {
    if (transaction.status === 'Planned') continue
    const day = byDay.get(transaction.transactionDate)
    if (day) day.push(transaction)
    else byDay.set(transaction.transactionDate, [transaction])
  }

  return {
    planned,
    days: [...byDay]
      .map(([day, items]) => ({ day, transactions: items }))
      .sort((a, b) => b.day.localeCompare(a.day)),
  }
}
