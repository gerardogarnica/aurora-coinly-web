import type { Transaction } from '@/features/transactions/services/transactions.service'
import { sumByCurrency, type Total } from '@/shared/lib/sum-by-currency'

export interface CategorySpending {
  categoryId: string
  name: string
  icon: string
  color: string
  amount: number
}

export interface Spending {
  /** The most spent first. */
  categories: CategorySpending[]
  total: number
  /** Coins of different currencies can't be compared: the others only go in text. */
  others: Total[]
}

/** What already happened, paid or not. A plan isn't an expense yet. */
export function getSpending(transactions: Transaction[], currency: string): Spending {
  const expenses = transactions.filter(
    ({ type, status }) => type === 'Expense' && (status === 'Paid' || status === 'Pending'),
  )
  const totals = sumByCurrency(expenses)
  const categories = new Map<string, CategorySpending & { items: Total[] }>()
  for (const { category, amount, currency: own } of expenses) {
    if (own !== currency) continue
    const { categoryId, categoryName: name, icon, color } = category
    const known = categories.get(categoryId) ?? { categoryId, name, icon, color, amount: 0, items: [] }
    known.items.push({ currency, amount })
    categories.set(categoryId, known)
  }

  return {
    categories: [...categories.values()]
      .map(({ items, ...category }) => ({ ...category, amount: sumByCurrency(items)[0].amount }))
      .sort((a, b) => b.amount - a.amount),
    total: totals.find((total) => total.currency === currency)?.amount ?? 0,
    others: totals.filter((total) => total.currency !== currency),
  }
}

/** The first `limit` and the rest, for a pile. One alone doesn't need a pile. */
export function splitSpending(categories: CategorySpending[], limit: number) {
  if (categories.length <= limit + 1) return { inSight: categories, rest: [] }
  return { inSight: categories.slice(0, limit), rest: categories.slice(limit) }
}
