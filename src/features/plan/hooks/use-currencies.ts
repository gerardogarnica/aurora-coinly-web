import { useWallets } from '@/features/wallets/hooks/use-wallets'

/** The currencies someone keeps money in, dollars first: what a form offers. */
export function useCurrencies(): string[] {
  const { data: wallets = [] } = useWallets()
  const currencies = new Set(wallets.filter((wallet) => !wallet.isArchived).map((wallet) => wallet.currencyCode))
  return currencies.size > 0 ? [...currencies].sort().reverse() : ['USD']
}
