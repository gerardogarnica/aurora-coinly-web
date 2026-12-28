import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { WalletRow } from '@/features/wallets/components/wallet-row'
import { NEW_WALLET_PATH, walletPath } from '@/features/wallets/constants/paths'
import type { Wallet } from '@/features/wallets/services/wallets.service'
import { useOriginState } from '@/shared/lib/use-origin'

/** The account where the money for the occasional expenses waits. */
export function OccasionalWallets({ wallets }: { wallets: Wallet[] }) {
  const origin = useOriginState()
  const mine = wallets.filter((wallet) => !wallet.isArchived && wallet.purpose === 'OccasionalExpenses')

  if (mine.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-base text-tinta-suave">
          Crea una cuenta de ahorro para gastos ocasionales y Coinly te dirá cuánto llevas apartado.
        </p>
        <Link to={NEW_WALLET_PATH} state={origin} className={buttonVariants()}>
          Crear cuenta
        </Link>
      </div>
    )
  }
  return (
    <ul aria-label="Lo que tienes apartado">
      {mine.map((wallet) => (
        <li key={wallet.walletId}>
          <Link
            to={walletPath(wallet.walletId)}
            className="-mx-3 block rounded-2xl px-3 transition-colors hover:bg-patina-clara/60"
          >
            <WalletRow wallet={wallet} />
          </Link>
        </li>
      ))}
    </ul>
  )
}
