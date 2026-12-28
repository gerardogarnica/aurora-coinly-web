import { cn } from '@/lib/utils'
import { formatMoney } from '@/shared/lib/money'

interface MoneyProps {
  amount: number
  /** Money coming in: green, with "+". An expense has no color or sign of its own. */
  income?: boolean
  /** Only for the main figure of a screen. */
  symbol?: boolean
  className?: string
}

export function Money({ amount, income = false, symbol = false, className }: MoneyProps) {
  return (
    <span className={cn('font-bold whitespace-nowrap', income && 'text-ingreso', className)}>
      {income && '+'}
      {symbol && '$'}
      {formatMoney(amount)}
    </span>
  )
}
