import type { ReactNode } from 'react'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'

interface FormGateProps {
  title: string
  closeTo: string
  /** Which one failed, if any. Without it, they are still loading. */
  failed?: { error: Error | null; refetch: () => unknown; isFetching: boolean }
  /** Instead of the form, once everything is here. */
  children?: ReactNode
}

/** A form that can't be shown yet, or at all. */
export function FormGate({ title, closeTo, failed, children }: FormGateProps) {
  return (
    <>
      <PageHeader title={title} back={{ to: closeTo, label: 'Cerrar', close: true }} />
      {failed && <QueryError title="No pudimos abrirlo" query={failed} />}
      {!failed &&
        (children ?? (
          <div className="contenedor pt-6">
            <ListSkeleton />
          </div>
        ))}
    </>
  )
}
