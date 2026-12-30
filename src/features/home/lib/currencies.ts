import type { CurrencySummary, Dashboard } from '../services/dashboard.service'

/** The currency of the first everyday account goes first: it is the one of the big figure and the coins. */
export function orderCurrencies({ currencies, wallets }: Dashboard): CurrencySummary[] {
  const main = wallets.find((wallet) => wallet.type === 'Daily')?.currencyCode
  return [...currencies].sort((a, b) => Number(b.currency === main) - Number(a.currency === main))
}

/** `en Visa`, or `a crédito` when it is owed with several methods. */
export function describeDebt(debts: CurrencySummary['debts']): string {
  return debts.length === 1 ? `en ${debts[0].name}` : 'a crédito'
}
