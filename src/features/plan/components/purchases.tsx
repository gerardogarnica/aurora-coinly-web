import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { transactionPath } from '@/features/transactions/constants/paths'
import { formatShortDay } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { plural } from '@/shared/lib/plural'
import type { Purchase } from '../services/plan.service'

/** What adds up to the spending of a budget or a goal, folded: it is there to check a figure. */
export function Purchases({ purchases }: { purchases: Purchase[] }) {
  if (purchases.length === 0) return null

  return (
    <details className="group mt-1">
      <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-full text-base font-semibold underline underline-offset-4 [&::-webkit-details-marker]:hidden">
        Ver {purchases.length === 1 ? 'la compra' : `las ${plural(purchases.length, 'compra')}`}
        <ChevronDown aria-hidden="true" size={18} className="transition-transform group-open:rotate-180" />
      </summary>
      <ul>
        {purchases.map(({ transactionId, date, description, amount, status }) => (
          <li key={transactionId}>
            <Link
              to={transactionPath(transactionId)}
              className="-mx-3 flex min-h-11 items-center gap-3 rounded-2xl px-3 py-1 text-base transition-colors hover:bg-patina-clara/60"
            >
              <span className="w-13 shrink-0 text-tinta-suave">{formatShortDay(date)}</span>
              <span className="min-w-0 flex-1 leading-tight">
                {description}
                {status === 'Pending' && <span className="block text-nota text-tinta-suave">Por pagar</span>}
              </span>
              <span className="font-bold">{formatMoney(amount)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </details>
  )
}
