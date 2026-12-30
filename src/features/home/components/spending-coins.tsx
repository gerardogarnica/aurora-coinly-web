import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Sheet } from '@/components/ui/sheet'
import { categoryListPath } from '@/features/transactions/constants/paths'
import { cn } from '@/lib/utils'
import { Coin } from '@/shared/components/coin'
import { Money } from '@/shared/components/money'
import { NamedIcon } from '@/shared/components/named-icon'
import { coinEdge, toCoinColor } from '@/shared/lib/coin-color'
import { formatMoney } from '@/shared/lib/money'
import { useWidth } from '../hooks/use-width'
import { fitCoinLabel } from '../lib/coin-label'
import { packCoins, type PackedCoin } from '../lib/pack-coins'
import { splitSpending } from '../lib/spending'
import type { CategorySpending } from '../services/dashboard.service'

/** A phone of 390 px, without its margins. */
const PHONE_WIDTH = 350
const WIDE = 440

interface SpendingCoinsProps {
  /** The most spent first. */
  categories: CategorySpending[]
  /** `diciembre` */
  month: string
}

/** Where the money went: each category is a coin, the bigger the more it took. */
export function SpendingCoins({ categories, month }: SpendingCoinsProps) {
  const [ref, width] = useWidth<HTMLUListElement>(PHONE_WIDTH)
  const [showsRest, setShowsRest] = useState(false)

  const { inSight, rest } = splitSpending(categories, width >= WIDE ? 7 : 5)
  const restAmount = rest.reduce((cents, { amount }) => cents + Math.round(amount * 100), 0) / 100
  const height = Math.round(Math.min(420, width * 0.85))

  // The pile goes in its place by size, whatever it is, so the coins still fit together.
  const amounts = [...inSight.map((category) => category.amount), ...(rest.length > 0 ? [restAmount] : [])]
  const order = amounts.map((_, index) => index).sort((a, b) => amounts[b] - amounts[a])
  const packed = packCoins(
    order.map((index) => amounts[index]),
    { width: width - 6, height: height - 6, minRadius: 34 },
  )
  const coinOf = (index: number) => packed[order.indexOf(index)]

  return (
    <>
      <ul ref={ref} aria-label={`Gasto de ${month} por categoría`} className="relative w-full" style={{ height }}>
        {inSight.map((category, index) => (
          <li key={category.categoryId}>
            <SpendingCoin category={category} coin={coinOf(index)} />
          </li>
        ))}
        {rest.length > 0 && (
          <li>
            <button
              type="button"
              onClick={() => setShowsRest(true)}
              style={placeOf(coinOf(inSight.length))}
              className={cn(
                COIN_CLASS,
                'bg-patina-pila shadow-[4px_4px_0_-1px_var(--color-patina-pila),4px_4px_0_1px_var(--color-tinta)]',
              )}
            >
              <span className="text-base font-semibold">{rest.length} más</span>
              <span className="text-base font-bold">{formatMoney(restAmount)}</span>
            </button>
          </li>
        )}
      </ul>

      <Sheet title={`También en ${month}`} open={showsRest} onClose={() => setShowsRest(false)}>
        <ul>
          {rest.map(({ categoryId, name, icon, color, amount }) => (
            <li key={categoryId}>
              <Link
                to={categoryListPath(categoryId)}
                className="-mx-2 flex min-h-14.5 items-center gap-3 rounded-2xl px-2 transition-colors hover:bg-patina-clara"
              >
                <Coin icon={icon} color={color} />
                <span className="min-w-0 flex-1 leading-tight font-semibold">{name}</span>
                <Money amount={amount} className="text-lg" />
              </Link>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  )
}

const COIN_CLASS =
  'absolute flex flex-col items-center justify-center rounded-full border-2 border-tinta leading-[1.1] transition-transform hover:scale-[1.03] active:scale-[0.98]'

function placeOf({ x, y, radius }: PackedCoin) {
  return { left: x - radius, top: y - radius, width: radius * 2, height: radius * 2 }
}

function SpendingCoin({ category: { categoryId, name, icon, color, amount }, coin }: { category: CategorySpending; coin: PackedCoin }) {
  const { radius } = coin
  const fill = toCoinColor(color)
  const text = formatMoney(amount)
  const { lines, fontSize, amountSize } = fitCoinLabel(name, text, radius)

  return (
    <Link
      to={categoryListPath(categoryId)}
      aria-label={`${name} ${text}`}
      style={{ ...placeOf(coin), background: fill, boxShadow: radius >= 46 ? coinEdge(fill) : undefined }}
      className={COIN_CLASS}
    >
      <NamedIcon name={icon} className={radius > 60 ? 'size-6.5' : 'size-5'} />
      {lines.map((line, index) => (
        <span key={line} style={{ fontSize }} className={cn('font-semibold whitespace-nowrap', index === 0 && 'mt-0.75')}>
          {line}
        </span>
      ))}
      <span style={{ fontSize: amountSize }} className={cn('font-bold', lines.length === 0 && 'mt-0.5')}>
        {text}
      </span>
    </Link>
  )
}
