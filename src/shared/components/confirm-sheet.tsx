import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { FormError } from './form-error'

interface ConfirmSheetProps {
  title: string
  /** What will happen, in one or two sentences. */
  description: ReactNode
  confirmLabel: string
  open: boolean
  onClose: () => void
  onConfirm: () => void
  isPending: boolean
  error?: Error | null
}

export function ConfirmSheet({
  title,
  description,
  confirmLabel,
  open,
  onClose,
  onConfirm,
  isPending,
  error,
}: ConfirmSheetProps) {
  return (
    <Sheet title={title} description={description} open={open} onClose={onClose}>
      <FormError error={error} />
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <Button variant="principal" size="lg" className="sm:flex-1" disabled={isPending} onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <Button size="lg" className="sm:flex-1" onClick={onClose}>
          Cancelar
        </Button>
      </div>
    </Sheet>
  )
}
