import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'
import { toCoinColor } from '@/shared/lib/coin-color'
import { NamedIcon } from './named-icon'

/** From this size on, a coin has the inner edge of a real one and room around its icon. */
const LARGE = 80

export type CoinFace = 'full' | 'half' | 'outline'

interface CoinProps {
  icon: string
  /** The hex color the API sends. */
  color: string
  /** A transaction's state: `full` paid, `half` to pay, `outline` planned. Never a percentage. */
  face?: CoinFace
  size?: number
  className?: string
}

/**
 * An expense, an income or a category. A place that holds money is a `Box`. It is decorative:
 * the name and the state must also be in text next to it.
 */
export function Coin({ icon, color, face = 'full', size = 44, className }: CoinProps) {
  const fill = toCoinColor(color)
  const background: Record<CoinFace, string> = {
    full: fill,
    half: `linear-gradient(to top, ${fill} 50%, var(--color-papel) 50%)`,
    outline: 'var(--color-papel)',
  }
  const isLarge = size >= LARGE
  const style: CSSProperties = { width: size, height: size, background: background[face] }
  if (isLarge) style.boxShadow = `inset 0 0 0 4px ${fill}, inset 0 0 0 5.5px rgb(12 43 44 / 0.33)`

  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn(
        'grid shrink-0 place-items-center rounded-full border-2 border-tinta',
        face === 'outline' && 'border-dashed',
        className,
      )}
    >
      <NamedIcon name={icon} size={Math.round(size * (isLarge ? 0.3 : 0.44))} />
    </span>
  )
}
