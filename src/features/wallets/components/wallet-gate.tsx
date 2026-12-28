import type { ReactNode } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { WALLETS_PATH } from '@/app/layout/nav-items'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { QueryError } from '@/shared/components/query-error'
import { walletPath } from '../constants/paths'
import { useWallets } from '../hooks/use-wallets'
import type { Wallet } from '../services/wallets.service'

/**
 * Loads the wallet of the address for a screen that changes it. An archived one can't change: it goes
 * back to the list, also right after archiving it here, when the reload arrives before the redirect.
 */
export function WalletGate({ children }: { children: (wallet: Wallet) => ReactNode }) {
  const { id = '' } = useParams()
  const query = useWallets()
  const wallet = query.data?.find((item) => item.walletId === id)

  if (query.isError) return <QueryError title="No pudimos cargar la cuenta" query={query} />
  if (!query.data) {
    return (
      <div className="contenedor pt-6">
        <ListSkeleton />
      </div>
    )
  }
  if (!wallet) return <Navigate to={walletPath(id)} replace />
  if (wallet.isArchived) return <Navigate to={WALLETS_PATH} replace />
  return children(wallet)
}
