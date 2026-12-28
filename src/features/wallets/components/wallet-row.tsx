import type { ReactNode } from 'react'
import { Box } from '@/shared/components/box'
import { Money } from '@/shared/components/money'
import type { PaymentMethod } from '../services/methods.service'
import type { Wallet } from '../services/wallets.service'
import { PURPOSE_LABEL } from '../constants/labels'

const list = new Intl.ListFormat('es')

/** "Paga con Débito" for an everyday account, its purpose for a savings one. */
function describe(wallet: Wallet, methods: PaymentMethod[]): string | null {
  if (wallet.purpose) return PURPOSE_LABEL[wallet.purpose]
  const names = methods
    .filter((method) => !method.isArchived && method.wallet?.walletId === wallet.walletId)
    .map((method) => method.name)
  return names.length ? `Paga con ${list.format(names)}` : null
}

interface WalletRowProps {
  wallet: Wallet
  methods?: PaymentMethod[]
  /** Replaces the balance at the right. */
  end?: ReactNode
}

export function WalletRow({ wallet, methods = [], end }: WalletRowProps) {
  const description = describe(wallet, methods)

  return (
    <span className="flex min-h-14.5 items-center gap-3">
      <Box icon={wallet.icon} color={wallet.color} />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block font-semibold">{wallet.name}</span>
        {description && <span className="text-nota text-tinta-suave">{description}</span>}
      </span>
      {end ?? <Money amount={wallet.balance} className="text-lg" />}
    </span>
  )
}
