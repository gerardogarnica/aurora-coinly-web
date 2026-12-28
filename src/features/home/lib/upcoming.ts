import { confirmTransactionPath, payPath, transactionPath } from '@/features/transactions/constants/paths'
import { isDue } from '@/features/transactions/lib/describe'
import { groupByDue } from '@/features/transactions/lib/dues'
import type { Transaction } from '@/features/transactions/services/transactions.service'
import { CREDIT_BOX } from '@/features/wallets/constants/labels'
import { addDays, formatDay, formatWeekday, today, toMonth } from '@/shared/lib/dates'
import { sumByCurrency, type Total } from '@/shared/lib/sum-by-currency'

export interface Upcoming {
  id: string
  day: string
  name: string
  when: string
  icon: string
  color: string
  /** `outline` hasn't happened; `half` is owed. */
  face: 'outline' | 'half'
  isIncome: boolean
  totals: Total[]
  /** The day came: this is what to do about it. */
  action: 'Confirmar' | 'Pagar' | null
  /** A payment that is late costs money. A plan that is late, nothing. */
  isLate: boolean
  to: string
}

/** `miércoles 30` this week, `5 de enero` later. */
function describeWhen(day: string, isPlan: boolean): string {
  const now = today()
  if (day === now) return 'hoy'
  if (day < now) {
    const isThisMonth = toMonth(day) === toMonth(now)
    return isPlan ? `era para el ${isThisMonth ? Number(day.slice(8)) : formatDay(day)}` : `venció el ${formatDay(day)}`
  }
  return day < addDays(now, 7) ? formatWeekday(day).toLowerCase() : formatDay(day)
}

/** What was planned and what is owed, together by date: money that will move, the first to move first. */
export function getUpcoming(plans: Transaction[], pending: Transaction[]): Upcoming[] {
  const methods = new Map(
    pending.flatMap(({ paymentMethod }) => (paymentMethod ? [[paymentMethod.paymentMethodId, paymentMethod.name]] : [])),
  )

  const planned = plans.map((plan): Upcoming => {
    const canConfirm = isDue(plan)
    return {
      id: plan.transactionId,
      day: plan.transactionDate,
      name: plan.description,
      when: describeWhen(plan.transactionDate, true),
      icon: plan.category.icon,
      color: plan.category.color,
      face: 'outline',
      isIncome: plan.type === 'Income',
      totals: [{ currency: plan.currency, amount: plan.amount }],
      action: canConfirm ? 'Confirmar' : null,
      isLate: false,
      to: canConfirm ? confirmTransactionPath(plan.transactionId) : transactionPath(plan.transactionId),
    }
  })

  const owed = [...methods].flatMap(([methodId, name]) =>
    groupByDue(pending, methodId).map(({ day, transactions }): Upcoming => {
      const isLate = day < today()
      return {
        id: `${methodId}-${day}`,
        day,
        name: `Pago de ${name}`,
        when: describeWhen(day, false),
        ...CREDIT_BOX,
        face: 'half',
        isIncome: false,
        totals: sumByCurrency(transactions),
        action: day <= today() ? 'Pagar' : null,
        isLate,
        to: payPath(methodId),
      }
    }),
  )

  return [...planned, ...owed].sort((a, b) => a.day.localeCompare(b.day))
}
