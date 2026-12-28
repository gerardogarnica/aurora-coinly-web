import { cn } from '@/lib/utils'
import { toCoinColor } from '@/shared/lib/coin-color'
import { NamedIcon } from './named-icon'

interface BoxProps {
  icon: string
  /** The hex color the API sends. */
  color: string
  size?: number
  className?: string
}

/** An account or a payment method: where money is kept. Decorative, its name goes next to it. */
export function Box({ icon, color, size = 44, className }: BoxProps) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, borderRadius: size * 0.27, background: toCoinColor(color) }}
      className={cn('grid shrink-0 place-items-center border-2 border-tinta', className)}
    >
      <NamedIcon name={icon} size={Math.round(size * 0.46)} />
    </span>
  )
}
