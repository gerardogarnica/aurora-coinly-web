import { cn } from '@/lib/utils'
import { toCoinColor } from '@/shared/lib/coin-color'
import { NamedIcon } from './named-icon'

interface BoxProps {
  icon: string
  /** The hex color the API sends. */
  color: string
  /** Its size, `size-11` by default, and position. */
  className?: string
}

/** An account or a payment method: where money is kept. Decorative, its name goes next to it. */
export function Box({ icon, color, className }: BoxProps) {
  return (
    <span
      aria-hidden="true"
      style={{ background: toCoinColor(color) }}
      className={cn('grid size-11 shrink-0 place-items-center rounded-[27%] border-2 border-tinta', className)}
    >
      <NamedIcon name={icon} className="size-[50%]" />
    </span>
  )
}
