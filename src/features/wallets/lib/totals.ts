import { sumByCurrency, type Total } from '@/shared/lib/sum-by-currency'
import type { Wallet, WalletType } from '../services/wallets.service'

/** The sum of the active wallets of a type, by currency. */
export function getTotals(wallets: Wallet[], type: WalletType): Total[] {
  const totals = sumByCurrency(
    wallets
      .filter((wallet) => wallet.type === type && !wallet.isArchived)
      .map(({ currencyCode, balance }) => ({ currency: currencyCode, amount: balance })),
  )
  return totals.length > 0 ? totals : [{ currency: 'USD', amount: 0 }]
}
