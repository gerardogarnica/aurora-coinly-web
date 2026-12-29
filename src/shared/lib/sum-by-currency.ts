import { formatMoney } from './money'

export interface Total {
  currency: string
  amount: number
}

/** One total per currency: dollars and euros don't add up. In cents, so the decimals stay exact. */
export function sumByCurrency(items: Total[]): Total[] {
  const cents = new Map<string, number>()
  for (const { currency, amount } of items) {
    cents.set(currency, (cents.get(currency) ?? 0) + Math.round(amount * 100))
  }
  return [...cents].map(([currency, total]) => ({ currency, amount: total / 100 }))
}

/** `72.82`, or `72.82 y 10.00 EUR`. Dollars are the ones that go without saying. */
export function describeTotals(totals: Total[]): string {
  return totals
    .map(({ currency, amount }) => (currency === 'USD' ? formatMoney(amount) : `${formatMoney(amount)} ${currency}`))
    .join(' y ')
}
