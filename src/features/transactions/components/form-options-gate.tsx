import type { ReactNode } from 'react'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'
import { useFormOptions, type FormOptions } from '../hooks/use-form-options'

interface FormOptionsGateProps {
  title: string
  closeTo: string
  children: (options: FormOptions) => ReactNode
}

/** Loads the categories, the methods and the accounts a form needs. */
export function FormOptionsGate({ title, closeTo, children }: FormOptionsGateProps) {
  const { options, failed } = useFormOptions()
  if (options) return children(options)

  return (
    <>
      <PageHeader title={title} back={{ to: closeTo, label: 'Cerrar', close: true }} />
      <div className="contenedor pt-4">
        {failed ? <QueryError title="No pudimos cargar el formulario" query={failed} /> : <ListSkeleton />}
      </div>
    </>
  )
}
