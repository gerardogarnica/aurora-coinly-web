import type { PaymentMethod } from '../services/methods.service'
import type { Wallet } from '../services/wallets.service'

const list = new Intl.ListFormat('es')

/** The active methods that pay with a wallet: `Débito y DeUna`. Empty when there are none. */
export function getMethodNames(wallet: Pick<Wallet, 'walletId'>, methods: PaymentMethod[]): string {
  return list.format(
    methods
      .filter((method) => !method.isArchived && method.wallet?.walletId === wallet.walletId)
      .map((method) => method.name),
  )
}
