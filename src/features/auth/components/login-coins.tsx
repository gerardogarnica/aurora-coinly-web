import { CoinPile, type PiledCoin } from '@/shared/components/coin-pile'

/** Categories of the API's starter catalog. */
const COINS: PiledCoin[] = [
  { icon: 'house', color: '#6366f1', size: 220, left: 0, top: 27 },
  { icon: 'shopping-cart', color: '#22c55e', size: 165, left: 212, top: 121 },
  { icon: 'utensils', color: '#f97316', size: 120, left: 207, top: 0 },
  { icon: 'plug', color: '#f59e0b', size: 90, left: 325, top: 51 },
  { icon: 'car', color: '#3b82f6', size: 105, left: 379, top: 124 },
  { icon: 'plane', color: '#14b8a6', size: 80, left: 147, top: 230 },
]

/** Coinly's idea at a glance: spending as coins, the bigger the more it took. */
export function LoginCoins({ className }: { className?: string }) {
  return <CoinPile coins={COINS} width={484} height={310} className={className} />
}
