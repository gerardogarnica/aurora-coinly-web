import { cn } from '@/lib/utils'
import { Coin } from './coin'

export interface PiledCoin {
  icon: string
  color: string
  /** Pixels in the space `width` × `height` the pile was drawn in. */
  left: number
  top: number
  size: number
}

interface CoinPileProps {
  coins: PiledCoin[]
  width: number
  height: number
  /** Its width on the page. The pile scales to it. */
  className?: string
}

/** Coins thrown together, as an illustration. */
export function CoinPile({ coins, width, height, className }: CoinPileProps) {
  return (
    <div aria-hidden="true" className={cn('relative', className)} style={{ aspectRatio: `${width} / ${height}` }}>
      {coins.map(({ icon, color, left, top, size }) => (
        <Coin
          key={icon}
          icon={icon}
          color={color}
          className="absolute aspect-square h-auto"
          style={{
            left: `${(left / width) * 100}%`,
            top: `${(top / height) * 100}%`,
            width: `${(size / width) * 100}%`,
          }}
        />
      ))}
    </div>
  )
}
