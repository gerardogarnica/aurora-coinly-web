import type { ReactNode } from 'react'
import { AmountBar } from '@/shared/components/amount-bar'
import { toCoinColor } from '@/shared/lib/coin-color'
import { formatMoney } from '@/shared/lib/money'
import { describeTotals } from '@/shared/lib/sum-by-currency'

interface SpendingBarProps {
  title: ReactNode
  spent: number
  amount: number
  /** As the API gives it: over the amount it is negative. */
  remaining: number
  currency: string
  /** The hex color of its category. */
  color: string
  /** After "640.00 de 900.00". */
  detail?: string
}

/** What was spent of a budget or a goal, with what is left or how much it went over. */
export function SpendingBar({ title, spent, amount, remaining, currency, color, detail = '' }: SpendingBarProps) {
  return (
    <>
      <span className="flex items-baseline justify-between gap-2">
        <span className="min-w-0 font-semibold break-words">{title}</span>{' '}
        <span className="shrink-0 text-[0.9375rem]">
          {remaining < 0 ? (
            <strong className="text-exceso">Te pasaste {formatMoney(-remaining)}</strong>
          ) : remaining === 0 ? (
            <span className="text-tinta-suave">Completo</span>
          ) : (
            <>
              Quedan <strong>{formatMoney(remaining)}</strong>
            </>
          )}
        </span>
      </span>
      <AmountBar value={spent} max={amount} color={toCoinColor(color)} className="mt-1 mb-0.75" />
      <span className="block text-nota text-tinta-suave">
        {formatMoney(spent)} de {describeTotals([{ currency, amount }])}
        {detail}
      </span>
    </>
  )
}
