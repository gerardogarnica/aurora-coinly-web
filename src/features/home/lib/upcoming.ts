import { confirmTransactionPath, payPath, transactionPath } from '@/features/transactions/constants/paths'
import { CREDIT_BOX } from '@/features/wallets/constants/labels'
import { addDays, formatDay, formatWeekday, toMonth } from '@/shared/lib/dates'
import type { Total } from '@/shared/lib/sum-by-currency'
import type { Dashboard } from '../services/dashboard.service'

export interface Upcoming {
  id: string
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
function describeWhen(day: string, today: string, isPlan: boolean): string {
  if (day === today) return 'hoy'
  if (day < today) {
    const isThisMonth = toMonth(day) === toMonth(today)
    return isPlan ? `era para el ${isThisMonth ? Number(day.slice(8)) : formatDay(day)}` : `venció el ${formatDay(day)}`
  }
  return day < addDays(today, 7) ? formatWeekday(day).toLowerCase() : formatDay(day)
}

/** What was planned and what is owed, in the words and with the link of each one. */
export function describeUpcoming({ upcoming, today }: Dashboard): Upcoming[] {
  return upcoming.map((item): Upcoming => {
    const { date, amounts: totals } = item
    const itsDayCame = date <= today

    if (item.kind === 'CreditPayment') {
      const { paymentMethodId, name } = item.paymentMethod
      return {
        id: `${paymentMethodId}-${date}`,
        name: `Pago de ${name}`,
        when: describeWhen(date, today, false),
        ...CREDIT_BOX,
        face: 'half',
        isIncome: false,
        totals,
        action: itsDayCame ? 'Pagar' : null,
        isLate: item.isOverdue,
        to: payPath(paymentMethodId),
      }
    }

    const { transactionId, description, type, category } = item.planned
    return {
      id: transactionId,
      name: description,
      when: describeWhen(date, today, true),
      icon: category.icon,
      color: category.color,
      face: 'outline',
      isIncome: type === 'Income',
      totals,
      action: itsDayCame ? 'Confirmar' : null,
      isLate: false,
      to: itsDayCame ? confirmTransactionPath(transactionId) : transactionPath(transactionId),
    }
  })
}
