import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { Box } from '@/shared/components/box'
import { ColorGrid, IconGrid } from '@/shared/components/choice-grids'
import { WALLET_ICONS, type Appearance } from '../constants/appearance'

interface AppearanceButtonProps {
  value: Appearance
  onChange: (value: Appearance) => void
}

/** The box of a wallet. It opens the color and the icon, which matter less than the rest. */
export function AppearanceButton({ value, onChange }: AppearanceButtonProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        aria-label="Cambiar color e icono"
        onClick={() => setIsOpen(true)}
        className="relative shrink-0 rounded-[27%]"
      >
        <Box icon={value.icon} color={value.color} className="size-21" />
        <span className="absolute -right-1.75 -bottom-1.75 grid size-8 place-items-center rounded-full border-2 border-tinta bg-papel">
          <Pencil aria-hidden="true" size={15} strokeWidth={2.4} />
        </span>
      </button>
      <Sheet title="Color e icono" open={isOpen} onClose={() => setIsOpen(false)}>
        <div className="flex flex-col gap-5">
          <ColorGrid value={value.color} onChange={(color) => onChange({ ...value, color })} />
          <IconGrid value={value.icon} onChange={(icon) => onChange({ ...value, icon })} suggested={WALLET_ICONS} />
          <Button size="lg" onClick={() => setIsOpen(false)}>
            Listo
          </Button>
        </div>
      </Sheet>
    </>
  )
}
