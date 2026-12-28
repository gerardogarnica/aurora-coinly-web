import { ArrowLeftRight, ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { useContributions } from '@/features/plan/hooks/use-plan'
import { cn } from '@/lib/utils'
import { FormError } from '@/shared/components/form-error'
import { today, toMonth } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { NEW_WALLET_PATH, TRANSFER_PATH, walletPath } from '../constants/paths'
import { useWalletMutation } from '../hooks/use-wallets'
import type { PaymentMethod } from '../services/methods.service'
import { reactivateWallet, type Wallet, type WalletType } from '../services/wallets.service'
import { WalletRow } from './wallet-row'

const GROUPS: { type: WalletType; title: string; empty: string }[] = [
  { type: 'Daily', title: 'Día a día', empty: 'Aún no tienes una cuenta para tus gastos.' },
  { type: 'Savings', title: 'Ahorro', empty: 'Aún no tienes una cuenta de ahorro.' },
]

interface WalletListProps {
  wallets: Wallet[]
  methods: PaymentMethod[]
  selectedId?: string
  /** The one the desktop panel shows. */
  shownId?: string
}

export function WalletList({ wallets: all, methods, selectedId, shownId }: WalletListProps) {
  const wallets = all.filter((wallet) => !wallet.isArchived)
  // Only a note: if it fails, the accounts are still all here.
  const { data: contributions } = useContributions(toMonth(today()))
  const describeContribution = (walletId: string) => {
    const contribution = contributions?.find((item) => item.wallet.walletId === walletId)
    if (!contribution) return undefined
    return contribution.remaining > 0 ? `Faltan ${formatMoney(contribution.remaining)}` : 'Aporte listo'
  }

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
                    <WalletRow wallet={wallet} methods={methods} note={describeContribution(wallet.walletId)} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {wallets.length === 0 && (
        <Link
          to={NEW_WALLET_PATH}
          className={cn(buttonVariants({ variant: 'principal', size: 'lg' }), 'mt-3 w-full text-cuerpo')}
        >
          Crear tu primera cuenta
        </Link>
      )}
      {wallets.length > 1 && (
        <Link
          to={TRANSFER_PATH}
          className={cn(buttonVariants({ variant: 'principal', size: 'lg' }), 'mt-3 w-full text-cuerpo lg:hidden')}
        >
          <ArrowLeftRight aria-hidden="true" size={19} strokeWidth={2.6} />
          Transferir entre cuentas
        </Link>
      )}
      <ArchivedWallets wallets={all.filter((wallet) => wallet.isArchived)} />
    </>
  )
}

function ArchivedWallets({ wallets }: { wallets: Wallet[] }) {
  const reactivate = useWalletMutation(reactivateWallet)
  if (wallets.length === 0) return null

  return (
    <details className="group mt-3">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-semibold [&::-webkit-details-marker]:hidden">
        Archivadas ({wallets.length})
        <ChevronDown aria-hidden="true" size={20} className="transition-transform group-open:rotate-180" />
      </summary>
      <FormError error={reactivate.error} />
      <ul>
        {wallets.map((wallet) => (
          <li key={wallet.walletId} className="flex min-h-14.5 items-center gap-3">
            <Link
              to={walletPath(wallet.walletId)}
              className="min-w-0 flex-1 py-2.5 font-semibold underline-offset-4 hover:underline"
            >
              {wallet.name}
            </Link>
            <Button
              aria-label={`Reactivar ${wallet.name}`}
              disabled={reactivate.isPending}
              onClick={() => reactivate.mutate(wallet.walletId)}
            >
              Reactivar
            </Button>
          </li>
        ))}
      </ul>
    </details>
  )
}
