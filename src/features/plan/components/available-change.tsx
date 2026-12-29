import { formatMoney } from '@/shared/lib/money'
import { useMonthlyPlan } from '../hooks/use-plan'
import { emptyPlan, getPlanned } from '../lib/parts'
import { nameMonth } from '../lib/schedule'

interface AvailableChangeProps {
  month: string
  currency: string
  /** What the form adds to the expected income or to the rest of the plan. */
  income?: number
  planned?: number
}

/** What saving would leave free in the plan of that month. Nothing to say without an expected income. */
export function AvailableChange({ month, currency, income = 0, planned = 0 }: AvailableChangeProps) {
  const { data } = useMonthlyPlan(month)
  if (!data) return null

  const plan = data.find((item) => item.currency === currency) ?? emptyPlan(currency)
  if (plan.income.planned === null && income === 0) return null

  const cents = Math.round(((plan.income.planned ?? 0) + income - getPlanned(plan) - planned) * 100)
  const after = cents / 100
  const { available: before } = plan
  const when = `desde ${nameMonth(month).toLowerCase()}`

  return (
    <p className="mb-3 flex items-baseline justify-between gap-3 text-base">
      {after < 0 ? `Faltan en tu plan ${when}` : `Libre en tu plan ${when}`}
      <span className="shrink-0 whitespace-nowrap">
        {before !== null && before !== after && before >= 0 && after >= 0 && (
          <>
            <span className="sr-only">Antes </span>
            <s className="text-tinta-suave">{formatMoney(before)}</s>
            <span className="sr-only">, ahora </span>{' '}
          </>
        )}
        <strong className={after < 0 ? 'text-exceso' : undefined}>{formatMoney(Math.abs(after))}</strong>
      </span>
    </p>
  )
}
