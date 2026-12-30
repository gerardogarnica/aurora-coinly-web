import type { ReactNode } from 'react'
import { Box } from '@/shared/components/box'
import { Money } from '@/shared/components/money'
import type { PaymentMethod } from '../services/methods.service'
import type { Wallet } from '../services/wallets.service'
import { PURPOSE_LABEL } from '../constants/labels'
import { getMethodNames } from '../lib/method-names'

type WalletInRow = Pick<Wallet, 'walletId' | 'name' | 'icon' | 'color' | 'balance' | 'purpose'>

/** "Paga con Débito" for an everyday account, its purpose for a savings one. */
function describe(wallet: WalletInRow, methods: PaymentMethod[]): string | null {
  if (wallet.purpose) return PURPOSE_LABEL[wallet.purpose]
  const names = getMethodNames(wallet, methods)
  return names ? `Paga con ${names}` : null
}

interface WalletRowProps {
  wallet: WalletInRow
  methods?: PaymentMethod[]
  /** After its purpose: how this month's contribution is going. */
  note?: string
  /** Replaces the balance at the right. */
  end?: ReactNode
}

export function WalletRow({ wallet, methods = [], note, end }: WalletRowProps) {
  const description = [describe(wallet, methods), note].filter(Boolean).join('. ')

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
