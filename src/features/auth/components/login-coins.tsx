import { Coin } from '@/shared/components/coin'

/** Categories of the API's starter catalog. Sizes and positions are fractions of the group's width. */
const COINS = [
  { icon: 'house', color: '#6366f1', size: 0.44, left: 0, top: 0.053 },
  { icon: 'shopping-cart', color: '#22c55e', size: 0.33, left: 0.424, top: 0.242 },
  { icon: 'utensils', color: '#f97316', size: 0.24, left: 0.413, top: 0 },
  { icon: 'plug', color: '#f59e0b', size: 0.18, left: 0.649, top: 0.101 },
  { icon: 'car', color: '#3b82f6', size: 0.21, left: 0.757, top: 0.247 },
  { icon: 'plane', color: '#14b8a6', size: 0.16, left: 0.294, top: 0.46 },
]

/** Coinly's idea at a glance: spending as coins, the bigger the more it took. */
export function LoginCoins({ width }: { width: number }) {
  return (
    <div aria-hidden="true" className="relative" style={{ width: width * 0.967, height: width * 0.62 }}>
      {COINS.map(({ icon, color, size, left, top }) => (
        <span key={icon} className="absolute" style={{ left: width * left, top: width * top }}>
          <Coin icon={icon} color={color} size={width * size} />
        </span>
      ))}
    </div>
  )
}
