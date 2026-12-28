import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/shared/api/error-message'
import { MessageState } from './message-state'

interface QueryErrorProps {
  /** What didn't load: "No pudimos cargar tus cuentas". */
  title: string
  query: { error: Error | null; refetch: () => unknown; isFetching: boolean }
}

export function QueryError({ title, query }: QueryErrorProps) {
  return (
    <MessageState
      isError
      title={title}
      description={getErrorMessage(query.error)}
      action={
        <Button onClick={() => query.refetch()} disabled={query.isFetching}>
          Reintentar
        </Button>
      }
    />
  )
}
