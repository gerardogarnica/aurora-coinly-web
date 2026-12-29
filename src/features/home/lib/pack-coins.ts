export interface PackedCoin {
  /** Its center. */
  x: number
  y: number
  radius: number
}

interface Space {
  width: number
  height: number
  /** Below this, a coin can't be touched or read. */
  minRadius: number
}

const GAP = 3
const ANGLES = Array.from({ length: 24 }, (_, step) => -Math.PI / 4 + (step * Math.PI) / 12)

type Point = Pick<PackedCoin, 'x' | 'y'>

/** The two places where a circle touches both `a` and `b`. */
function touchBoth(a: PackedCoin, b: PackedCoin, radius: number): Point[] {
  const [toA, toB] = [a.radius + radius + GAP, b.radius + radius + GAP]
  const distance = Math.hypot(b.x - a.x, b.y - a.y)
  if (distance === 0 || distance > toA + toB) return []
  const along = (toA ** 2 - toB ** 2 + distance ** 2) / (2 * distance)
  const aside = Math.sqrt(Math.max(0, toA ** 2 - along ** 2))
  const [ux, uy] = [(b.x - a.x) / distance, (b.y - a.y) / distance]
  return [1, -1].map((side) => ({
    x: a.x + ux * along - uy * aside * side,
    y: a.y + uy * along + ux * aside * side,
  }))
}

function getBox(coins: PackedCoin[]) {
  const left = Math.min(...coins.map((coin) => coin.x - coin.radius))
  const top = Math.min(...coins.map((coin) => coin.y - coin.radius))
  return {
    left,
    top,
    width: Math.max(...coins.map((coin) => coin.x + coin.radius)) - left,
    height: Math.max(...coins.map((coin) => coin.y + coin.radius)) - top,
  }
}

/** Puts each coin against the others, where the group takes the least room in that space. */
function pile(radii: number[], { width, height }: Space): PackedCoin[] {
  const placed: PackedCoin[] = []
  for (const radius of radii) {
    if (placed.length === 0) {
      placed.push({ x: 0, y: 0, radius })
      continue
    }
    const candidates = placed.flatMap((coin, index) => [
      ...ANGLES.map((angle) => ({
        x: coin.x + Math.cos(angle) * (coin.radius + radius + GAP),
        y: coin.y + Math.sin(angle) * (coin.radius + radius + GAP),
      })),
      ...placed.slice(index + 1).flatMap((other) => touchBoth(coin, other, radius)),
    ])

    let best: { coin: PackedCoin; score: number } | null = null
    for (const { x, y } of candidates) {
      if (placed.some((coin) => Math.hypot(coin.x - x, coin.y - y) < coin.radius + radius + GAP - 0.01)) continue
      const coin = { x, y, radius }
      const box = getBox([...placed, coin])
      // The second part only decides between places that take the same room: closer to the biggest.
      const score = Math.max(box.width / width, box.height / height) + Math.hypot(x / width, y / height) * 0.05
      if (!best || score < best.score) best = { coin, score }
    }
    if (best) placed.push(best.coin)
  }
  return placed
}

/**
 * Coins with an area in proportion to their amounts, as big as the space allows. Give the amounts
 * from the biggest to the smallest. Only the tiny ones are bigger than they should.
 */
export function packCoins(amounts: number[], space: Space): PackedCoin[] {
  if (amounts.length === 0) return []
  const radiiAt = (scale: number) => amounts.map((amount) => Math.max(space.minRadius, Math.sqrt(amount) * scale))

  let [low, high] = [0, Math.min(space.width, space.height) / 2 / Math.sqrt(amounts[0])]
  let coins = pile(radiiAt(low), space)
  for (let step = 0; step < 14; step++) {
    const scale = step === 0 ? high : (low + high) / 2
    const next = pile(radiiAt(scale), space)
    const box = getBox(next)
    if (box.width <= space.width && box.height <= space.height) {
      coins = next
      low = scale
      if (step === 0) break
    } else {
      high = scale
    }
  }

  const box = getBox(coins)
  const [moveX, moveY] = [(space.width - box.width) / 2 - box.left, (space.height - box.height) / 2 - box.top]
  return coins.map(({ x, y, radius }) => ({ x: x + moveX, y: y + moveY, radius }))
}
