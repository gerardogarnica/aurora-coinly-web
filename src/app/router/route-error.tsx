import { Button } from '@/components/ui/button'
import { MessageState } from '@/shared/components/message-state'

/** Any screen that breaks. Often one whose file a new deployment replaced: reloading fixes it. */
export function RouteError() {
  return (
    <MessageState
      isPage
      isError
      title="No pudimos abrir esta pantalla"
      description={
        navigator.onLine
          ? 'Vuelve a cargarla. Lo que ya guardaste no se pierde.'
          : 'Parece que no tienes internet. Vuelve a cargarla cuando regrese la conexión.'
      }
      action={
        <Button variant="principal" onClick={() => window.location.reload()}>
          Volver a cargar
        </Button>
      }
    />
  )
}
