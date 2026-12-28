import { cn } from '@/lib/utils'
import { getBarParts } from '@/shared/lib/bar-parts'

interface AmountBarProps {
  value: number
  max: number
  /** Any CSS color. */
  color: string
  className?: string
}

/**
 * How much of a budget or a goal is used. Past `max`, the bar is the whole spending and the red
 * part is the excess. Decorative: the figures always go in text next to it.
 */
export function AmountBar({ value, max, color, className }: AmountBarProps) {
  const { used, over } = getBarParts(value, max)

  return (
    <div
      aria-hidden="true"
      className={cn('flex h-3.5 overflow-hidden rounded-full border-2 border-tinta bg-papel', className)}
    >
      {used > 0 && <span style={{ width: `${used}%`, background: color }} />}
      {over > 0 && (
        <span className={cn('bg-exceso-barra', used > 0 && 'border-l-2 border-tinta')} style={{ width: `${over}%` }} />
      )}
    </div>
  )
}
