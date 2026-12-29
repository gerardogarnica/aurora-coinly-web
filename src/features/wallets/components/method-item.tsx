import { useState } from 'react'
import { Archive, ChevronUp, Ellipsis, Pencil, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { IconButton } from '@/components/ui/icon-button'
import { cn } from '@/lib/utils'
import { Box } from '@/shared/components/box'
import { ConfirmSheet } from '@/shared/components/confirm-sheet'
import { FormError } from '@/shared/components/form-error'
import { CREDIT_BOX } from '../constants/labels'
import { editMethodPath } from '../constants/paths'
import { useWalletMutation } from '../hooks/use-wallets'
import { describeMethod } from '../lib/describe-method'
import { archiveMethod, setDefaultMethod, type PaymentMethod } from '../services/methods.service'

interface MethodItemProps {
  method: PaymentMethod
  isOpen: boolean
  onToggle: () => void
}

/** A payment method. Opened, it shows what can be done with it. */
export function MethodItem({ method, isOpen, onToggle }: MethodItemProps) {
  const [isArchiving, setIsArchiving] = useState(false)
  const makeDefault = useWalletMutation(() => setDefaultMethod(method.paymentMethodId))
  const archive = useWalletMutation(() => archiveMethod(method.paymentMethodId))
  const { icon, color } = method.wallet ?? CREDIT_BOX

  return (
    <div className={cn(isOpen && '-mx-3 my-1 rounded-[1.25rem] border-2 border-tinta px-2.5 pb-3')}>
      <div className="flex min-h-14.5 items-center gap-3">
        <Box icon={icon} color={color} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="flex flex-wrap items-center gap-x-2.5 font-semibold">
            {method.name}
            {method.isDefault && (
              <span className="rounded-full bg-patina px-2.25 py-0.5 text-nota">Predeterminado</span>
            )}
          </span>
          <span className="text-nota text-tinta-suave">{describeMethod(method)}</span>
        </span>
        <IconButton
          icon={isOpen ? ChevronUp : Ellipsis}
          label={isOpen ? `Cerrar acciones de ${method.name}` : `Acciones de ${method.name}`}
          aria-expanded={isOpen}
          onClick={onToggle}
          className={cn(!isOpen && '-mr-2.5')}
        />
      </div>

      {isOpen && (
        <>
          <FormError error={makeDefault.error} />
          <div className="flex flex-wrap gap-2">
            <Link
              to={editMethodPath(method.paymentMethodId)}
              className={cn(buttonVariants(), 'flex-1 px-3')}
            >
              <Pencil aria-hidden="true" size={18} className="max-sm:hidden" />
              Editar
            </Link>
            {!method.isDefault && (
              <Button
                className="flex-1 px-3"
                disabled={makeDefault.isPending}
                onClick={() => makeDefault.mutate(undefined, { onSuccess: onToggle })}
              >
                <Star aria-hidden="true" size={18} className="max-sm:hidden" />
                Predeterminar
              </Button>
            )}
            <Button className="flex-1 px-3" onClick={() => setIsArchiving(true)}>
              <Archive aria-hidden="true" size={18} className="max-sm:hidden" />
              Archivar
            </Button>
          </div>
        </>
      )}

      <ConfirmSheet
        title={`¿Archivar ${method.name}?`}
        description="Dejará de aparecer al registrar un gasto. Tus movimientos lo conservan y puedes reactivarlo después."
        confirmLabel="Archivar"
        open={isArchiving}
        onClose={() => {
          setIsArchiving(false)
          archive.reset()
        }}
        onConfirm={() => archive.mutate(undefined, { onSuccess: () => setIsArchiving(false) })}
        isPending={archive.isPending}
        error={archive.error}
      />
    </div>
  )
}
