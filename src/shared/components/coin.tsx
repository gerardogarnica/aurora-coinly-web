import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'
import { toCoinColor } from '@/shared/lib/coin-color'
import { NamedIcon } from './named-icon'

export type CoinFace = 'full' | 'half' | 'outline'

interface CoinProps {
  icon: string
  /** The hex color the API sends. */
  color: string
  /** A transaction's state: `full` paid, `half` to pay, `outline` planned. Never a percentage. */
  face?: CoinFace
  /** The inner edge of a real coin. For coins of 72 px or more. */
  ring?: boolean
  /** Its size, `size-11` by default, and position. */
  className?: string
  style?: CSSProperties
}

/**
 * An expense, an income or a category. A place that holds money is a `Box`. It is decorative:
 * the name and the state must also be in text next to it.
 */
export function Coin({ icon, color, face = 'full', ring = false, className, style }: CoinProps) {
  const fill = toCoinColor(color)
  const background: Record<CoinFace, string> = {
    full: fill,
    half: `linear-gradient(to top, ${fill} 50%, var(--color-papel) 50%)`,
    outline: 'var(--color-papel)',
  }

  return (
    <span
      aria-hidden="true"
      style={{
        background: background[face],
        boxShadow: ring ? `inset 0 0 0 4px ${fill}, inset 0 0 0 5.5px rgb(12 43 44 / 0.33)` : undefined,
        ...style,
      }}
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full border-2 border-tinta',
        face === 'outline' && 'border-dashed',
        className,
      )}
    >
      <NamedIcon name={icon} className={ring ? 'size-[36%]' : 'size-[46%]'} />
    </span>
  )
}
