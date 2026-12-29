import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { ApiError } from '@/shared/api/api-client'
import { getErrorMessage } from '@/shared/api/error-message'
import { ListSkeleton } from './list-skeleton'
import { MessageState } from './message-state'
import { PageHeader } from './page-header'
import { QueryError } from './query-error'

interface FormGateProps {
  title: string
  closeTo: string
  /** Which one failed, if any. Without it, they are still loading. */
  failed?: { error: Error | null; refetch: () => unknown; isFetching: boolean }
  failedTitle?: string
  /** Instead of the form, once everything is here. */
  children?: ReactNode
}

/** A form that can't be shown yet, or at all. It keeps the title and the way out: a phone has no menu there. */
export function FormGate({ title, closeTo, failed, failedTitle = 'No pudimos abrirlo', children }: FormGateProps) {
  return (
    <>
      <PageHeader title={title} back={{ to: closeTo, label: 'Cerrar', close: true }} />
      {failed && <Failure title={failedTitle} query={failed} closeTo={closeTo} />}
      {!failed &&
        (children ?? (
          <div className="contenedor pt-6">
            <ListSkeleton />
          </div>
        ))}
    </>
  )
}

function Failure({ title, query, closeTo }: { title: string; query: NonNullable<FormGateProps['failed']>; closeTo: string }) {
  // Trying again won't bring back what is gone.
  if (query.error instanceof ApiError && query.error.status === 404) {
    return (
      <MessageState
        title={getErrorMessage(query.error).replace(/\.$/, '')}
        action={
          <Link to={closeTo} className={buttonVariants()}>
            Volver
          </Link>
        }
      />
    )
  }
  return <QueryError title={title} query={query} />
}
