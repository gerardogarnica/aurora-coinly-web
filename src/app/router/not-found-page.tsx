import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { MessageState } from '@/shared/components/message-state'
import { HOME_PATH } from '@/shared/lib/return-to'

export function NotFoundPage() {
  return (
    <MessageState
      isPage
      title="Esta página no existe"
      description="Puede que el enlace esté mal escrito o que ya no sirva."
      action={
        <Link to={HOME_PATH} className={buttonVariants({ variant: 'principal' })}>
          Ir al inicio
        </Link>
      }
    />
  )
}
