import type { Transaction } from '@/features/transactions/services/transactions.service'
import type { Wallet } from '@/features/wallets/services/wallets.service'
import { sumByCurrency } from '@/shared/lib/sum-by-currency'

export interface Available {
  currency: string
  /** In the everyday accounts. Savings aren't for spending. */
  has: number
  /** Bought on credit and not paid yet, whenever it is due. */
  owes: number
  /** What is really there to spend: "Te quedan". */
  left: number
}

/**
 * One per currency, the one of the first everyday account first. The web works it out for now: when
 * the API gives the figure, this function is the only thing that goes.
 */
export function getAvailable(wallets: Wallet[], pending: Transaction[]): Available[] {
  const has = sumByCurrency(
    wallets
      .filter((wallet) => wallet.type === 'Daily' && !wallet.isArchived)
      .map(({ currencyCode, balance }) => ({ currency: currencyCode, amount: balance })),
  )
  const owes = sumByCurrency(pending)
  const find = (totals: typeof has, currency: string) => totals.find((total) => total.currency === currency)?.amount ?? 0

  const currencies = [...new Set([...has, ...owes].map((total) => total.currency))]
  return (currencies.length > 0 ? currencies : ['USD']).map((currency) => {
    const [mine, debt] = [find(has, currency), find(owes, currency)]
    return { currency, has: mine, owes: debt, left: Math.round((mine - debt) * 100) / 100 }
  })
}

/** `en Visa`, or `a crédito` when it is owed with several methods. */
export function describeDebt(pending: Transaction[]): string {
  const names = new Set(pending.map((transaction) => transaction.paymentMethod?.name))
  const [name] = names
  return names.size === 1 && name ? `en ${name}` : 'a crédito'
}
