import type { ReactNode } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'

interface SheetProps {
  title: string
  description?: ReactNode
  open: boolean
  onClose: () => void
  children: ReactNode
}

/** A short task over the current screen: from the bottom on a phone, centered on a desktop. */
export function Sheet({ title, description, open, onClose, children }: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-20 bg-tinta/50 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-20 mx-auto max-h-[88dvh] max-w-lg overflow-y-auto rounded-t-[1.75rem] border-2 border-b-0 border-tinta bg-papel px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] transition-[translate,opacity] duration-200 ease-out data-ending-style:translate-y-8 data-ending-style:opacity-0 data-starting-style:translate-y-8 data-starting-style:opacity-0 lg:top-1/2 lg:bottom-auto lg:-translate-y-1/2 lg:rounded-[1.75rem] lg:border-b-2 lg:px-7 lg:pt-5 lg:data-ending-style:-translate-y-1/2 lg:data-starting-style:-translate-y-1/2">
          <div className="flex items-center justify-between gap-3">
            <Dialog.Title className="text-xl font-extrabold">{title}</Dialog.Title>
            <Dialog.Close
              aria-label="Cerrar"
              className="-mr-2.5 grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-patina-clara"
            >
              <X aria-hidden="true" size={24} strokeWidth={2.3} />
            </Dialog.Close>
          </div>
          {description && <Dialog.Description className="mt-1 text-tinta-suave">{description}</Dialog.Description>}
          <div className="mt-4">{children}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
