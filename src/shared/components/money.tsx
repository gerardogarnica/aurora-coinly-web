import { cn } from '@/lib/utils'
import { currencySymbol, formatMoney } from '@/shared/lib/money'

interface MoneyProps {
  amount: number
  /** Money coming in: green, with "+". An expense has no color or sign of its own. */
  income?: boolean
  /** For a balance's history, where the amount itself says whether money came in or went out. */
  signed?: boolean
  /** Only for the main figure of a screen. */
  symbol?: boolean
  /** Shown when it isn't dollars. */
  currency?: string
  className?: string
}

export function Money({ amount, income = false, signed = false, symbol = false, currency = 'USD', className }: MoneyProps) {
  const comesIn = income || (signed && amount > 0)

  return (
    <span className={cn('font-bold whitespace-nowrap', comesIn && 'text-ingreso', className)}>
      {comesIn && '+'}
      {symbol && currencySymbol(currency)}
      {formatMoney(amount)}
      {!symbol && currency !== 'USD' && ` ${currency}`}
    </span>
  )
}
