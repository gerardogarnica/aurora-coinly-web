import type { Wallet, WalletType } from '../services/wallets.service'

/** The sum of the active wallets of a type, by currency: dollars and euros don't add up. */
export function getTotals(wallets: Wallet[], type: WalletType): { currency: string; amount: number }[] {
  const cents = new Map<string, number>()
  for (const wallet of wallets) {
    if (wallet.type !== type || wallet.isArchived) continue
    cents.set(wallet.currencyCode, (cents.get(wallet.currencyCode) ?? 0) + Math.round(wallet.balance * 100))
  }
  if (cents.size === 0) return [{ currency: 'USD', amount: 0 }]
  return [...cents].map(([currency, total]) => ({ currency, amount: total / 100 }))
}
