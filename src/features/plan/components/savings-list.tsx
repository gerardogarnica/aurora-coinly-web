import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { transferToPath } from '@/features/wallets/constants/paths'
import { cn } from '@/lib/utils'
import { Box } from '@/shared/components/box'
import { today, toMonth } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { useOriginState } from '@/shared/lib/use-origin'
import { contributionPath } from '../constants/paths'
import type { Contribution } from '../services/plan.service'

function describe({ contributed, remaining, withdrawn }: Contribution): string {
  const progress =
    remaining > 0
      ? `Faltan ${formatMoney(remaining)}`
      : `Apartado ${formatMoney(contributed)}${remaining < 0 ? `, ${formatMoney(-remaining)} de más` : ''}`
  return withdrawn > 0 ? `${progress}. Sacaste ${formatMoney(withdrawn)}` : progress
}

/** The savings accounts with a monthly contribution and whether this month's is there yet. */
export function SavingsList({ contributions, month }: { contributions: Contribution[]; month: string }) {
  const origin = useOriginState()

  return (
    <ul aria-label="Ahorro del mes">
      {contributions.map((contribution) => {
        const { savingsContributionId, wallet, amount, remaining, currency } = contribution
        return (
          <li key={savingsContributionId} className="flex min-h-14.5 items-center gap-3">
            <Link
              to={contributionPath(savingsContributionId, month)}
              state={origin}
              className="-ml-3 flex min-w-0 flex-1 items-center gap-3 rounded-2xl py-1.5 pl-3 transition-colors hover:bg-patina-clara/60"
            >
              <Box icon={wallet.icon} color={wallet.color} className="size-10" />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block font-semibold">{wallet.name}</span>{' '}
                <span className="text-nota text-tinta-suave">
                  {describe(contribution)}
                  {remaining > 0 && ` de ${formatMoney(amount)}`}
                  {currency !== 'USD' && ` ${currency}`}
                </span>
              </span>
            </Link>
            {remaining <= 0 && (
              <Check aria-hidden="true" size={22} strokeWidth={3} className="mr-1 shrink-0 text-ingreso" />
            )}
            {remaining > 0 && month === toMonth(today()) && (
              <Link
                to={transferToPath(wallet.walletId, remaining)}
                state={origin}
                aria-label={`Apartar para ${wallet.name}`}
                className={cn(buttonVariants({ variant: 'principal' }))}
              >
                Apartar
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}
