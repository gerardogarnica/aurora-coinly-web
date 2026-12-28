import { Check, ChevronDown } from 'lucide-react'
import { Sheet } from '@/components/ui/sheet'
import { Box } from '@/shared/components/box'
import { formatMoney } from '@/shared/lib/money'
import type { Wallet } from '../services/wallets.service'
import { WalletRow } from './wallet-row'

interface WalletCardProps {
  label: string
  wallet: Wallet
  /** What it adds to its balance, negative when it comes out. */
  change: number
  onClick: () => void
}

/** The account a movement uses, with its balance before and after. It opens the choice of another. */
export function WalletCard({ label, wallet, change, onClick }: WalletCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3.5 rounded-[1.375rem] border-2 border-borde px-4 py-3.5 text-left transition-colors hover:border-tinta"
    >
      <Box icon={wallet.icon} color={wallet.color} className="size-12" />
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block text-nota text-tinta-suave">{label}</span>
        <span className="block text-lg font-bold">{wallet.name}</span>
        <span className="block text-base">
          <BalanceChange balance={wallet.balance} change={change} />
        </span>
      </span>
      <ChevronDown aria-hidden="true" size={22} />
    </button>
  )
}

/** `1,284.60 → 1,239.60`. */
export function BalanceChange({ balance, change }: { balance: number; change: number }) {
  return (
    <>
      {formatMoney(balance)}
      {change !== 0 && (
        <>
          <span aria-hidden="true"> → </span>
          <span className="sr-only"> quedará en </span>
          <strong>{formatMoney(balance + change)}</strong>
        </>
      )}
    </>
  )
}

interface WalletSheetProps {
  title: string
  open: boolean
  onClose: () => void
  wallets: Wallet[]
  chosen?: Wallet
  onChoose: (wallet: Wallet) => void
}

export function WalletSheet({ title, open, onClose, wallets, chosen, onChoose }: WalletSheetProps) {
  return (
    <Sheet title={title} open={open} onClose={onClose}>
      <ul>
        {wallets.map((wallet) => {
          const isChosen = wallet.walletId === chosen?.walletId
          return (
            <li key={wallet.walletId}>
              <button
                type="button"
                aria-pressed={isChosen}
                onClick={() => onChoose(wallet)}
                className="-mx-2 block w-[calc(100%+1rem)] rounded-2xl px-2 text-left transition-colors hover:bg-patina-clara"
              >
                <WalletRow
                  wallet={wallet}
                  end={
                    <span className="flex items-center gap-2 font-bold">
                      {formatMoney(wallet.balance)}
                      {isChosen && <Check aria-hidden="true" size={21} strokeWidth={3} />}
                    </span>
                  }
                />
              </button>
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}
