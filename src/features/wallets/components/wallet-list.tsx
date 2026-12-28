import { ArrowLeftRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'
import { TRANSFER_PATH, walletPath } from '../constants/paths'
import type { PaymentMethod } from '../services/methods.service'
import type { Wallet, WalletType } from '../services/wallets.service'
import { WalletRow } from './wallet-row'

const GROUPS: { type: WalletType; title: string; empty: string }[] = [
  { type: 'Daily', title: 'Día a día', empty: 'Aún no tienes una cuenta para tus gastos.' },
  { type: 'Savings', title: 'Ahorro', empty: 'Aún no tienes una cuenta de ahorro.' },
]

interface WalletListProps {
  /** The active ones. */
  wallets: Wallet[]
  methods: PaymentMethod[]
  selectedId?: string
  /** The one the desktop panel shows. */
  shownId?: string
}

export function WalletList({ wallets, methods, selectedId, shownId }: WalletListProps) {
  return (
    <>
      {GROUPS.map(({ type, title, empty }, index) => {
        const group = wallets.filter((wallet) => wallet.type === type)
        return (
          <section key={type} className={cn(index > 0 && 'mt-2 border-t-2 border-patina-clara pt-3')}>
            <h2 className="text-[1.1875rem] font-bold lg:text-[1.3125rem]">{title}</h2>
            {group.length === 0 && <p className="py-3 text-tinta-suave">{empty}</p>}
            <ul>
              {group.map((wallet) => (
                <li key={wallet.walletId}>
                  <Link
                    to={walletPath(wallet.walletId)}
                    aria-current={wallet.walletId === selectedId ? 'true' : undefined}
                    className={cn(
                      '-mx-3 block rounded-2xl px-3 transition-colors hover:bg-patina-clara/60',
                      wallet.walletId === shownId && 'lg:bg-patina-clara',
                    )}
                  >
                    <WalletRow wallet={wallet} methods={methods} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {wallets.length > 1 && (
        <Link
          to={TRANSFER_PATH}
          className={cn(buttonVariants({ variant: 'principal', size: 'lg' }), 'mt-3 w-full text-cuerpo lg:hidden')}
        >
          <ArrowLeftRight aria-hidden="true" size={19} strokeWidth={2.6} />
          Transferir entre cuentas
        </Link>
      )}
    </>
  )
}
