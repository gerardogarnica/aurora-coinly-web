import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'
import { Coin } from '@/shared/components/coin'
import { describeTotals } from '@/shared/lib/sum-by-currency'
import type { Upcoming } from '../lib/upcoming'

/** Three on a phone, side by side; the first six in rows on a desktop. */
export function UpcomingList({ upcoming }: { upcoming: Upcoming[] }) {
  return (
    <ul className="grid grid-cols-3 gap-x-1 lg:block">
      {upcoming.slice(0, 6).map((item, index) => (
        <li key={item.id} className={cn('min-w-0', index >= 3 && 'hidden lg:block')}>
          <UpcomingItem item={item} />
        </li>
      ))}
    </ul>
  )
}

function UpcomingItem({ item }: { item: Upcoming }) {
  const { name, when, icon, color, face, isIncome, totals, action, isLate, to } = item
  const amount = (
    <span className={cn('font-bold', isIncome && 'text-ingreso')}>
      {isIncome && '+'}
      {describeTotals(totals)}
    </span>
  )

  return (
    <Link
      to={to}
      className="flex h-full flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-center leading-tight transition-colors hover:bg-patina-clara/60 lg:-mx-3 lg:min-h-14.5 lg:flex-row lg:gap-3 lg:px-3 lg:py-0 lg:text-left"
    >
      <Coin icon={icon} color={color} face={face} className="mb-1 lg:mb-0" />
      <span className="flex min-w-0 max-w-full flex-1 flex-col lg:block">
        <span className="line-clamp-2 font-semibold break-words lg:block">{name}</span>{' '}
        <span className={cn('text-nota lg:block lg:first-letter:uppercase', isLate ? 'font-semibold text-exceso' : 'text-tinta-suave')}>
          {/* With a button at the end, the amount leaves its place to it. */}
          {action && <span className="hidden text-tinta lg:inline">{amount}, </span>}
          {when}
        </span>
      </span>{' '}
      <span className={cn('lg:text-lg', action && 'lg:hidden')}>{amount}</span>
      {action && (
        <span className={cn(buttonVariants({ variant: 'principal' }), 'hidden lg:inline-flex')}>{action}</span>
      )}
    </Link>
  )
}
