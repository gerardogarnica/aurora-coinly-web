import type { ReactNode } from 'react'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import { ApiError } from '@/shared/api/api-client'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'
import { transactionPath } from '../constants/paths'
import { useTransaction } from '../hooks/use-transactions'
import type { Transaction, TransactionStatus } from '../services/transactions.service'

interface TransactionGateProps {
  title: string
  /** The states the screen works with. In any other, it goes back to the transaction. */
  allows: TransactionStatus[]
  children: (transaction: Transaction) => ReactNode
}

/** Loads the transaction of the address for a screen that changes it. */
export function TransactionGate({ title, allows, children }: TransactionGateProps) {
  const { id = '' } = useParams()
  const { search } = useLocation()
  const query = useTransaction(id)
  const back = { pathname: transactionPath(id), search }

  if (query.data) {
    return allows.includes(query.data.status) ? children(query.data) : <Navigate to={back} replace />
  }
  // The transaction's own screen says that it is gone.
  if (query.error instanceof ApiError && query.error.status === 404) return <Navigate to={back} replace />

  return (
    <>
      <PageHeader title={title} back={{ to: transactionPath(id) + search, label: 'Cerrar', close: true }} />
      <div className="contenedor pt-4">
        {query.isError ? <QueryError title="No pudimos cargar el movimiento" query={query} /> : <ListSkeleton />}
      </div>
    </>
  )
}
