import type { CoinFace } from '@/shared/components/coin'
import { describeDay, formatDay, formatWeekday, today, toMonth } from '@/shared/lib/dates'
import type { Transaction, TransactionStatus } from '../services/transactions.service'

/** The state on the coin: the design's own language. The state always goes in text too. */
export const FACE: Record<TransactionStatus, CoinFace> = {
  Planned: 'outline',
  Pending: 'half',
  Paid: 'full',
  Voided: 'full',
}

export const STATUS_LABEL: Record<TransactionStatus, string> = {
  Planned: 'Planificado',
  Pending: 'Por pagar',
  Paid: 'Pagado',
  Voided: 'Anulado',
}

/** Its day came: it can be confirmed. */
export function isDue({ status, transactionDate }: Transaction): boolean {
  return status === 'Planned' && transactionDate <= today()
}

/** The second line of a row. Its day is already in the heading, except in a planned one. */
export function describeInList(transaction: Transaction): string {
  const { status, transactionDate, maxPaymentDate, isOverdue, paymentMethod, wallet } = transaction
  if (status === 'Voided') return 'Anulado'
  if (status === 'Planned') {
    if (transactionDate === today()) return 'es para hoy'
    if (transactionDate > today()) return formatWeekday(transactionDate)
    const isThisMonth = toMonth(transactionDate) === toMonth(today())
    return `era para el ${isThisMonth ? Number(transactionDate.slice(8)) : formatDay(transactionDate)}`
  }
  const source = paymentMethod?.name ?? wallet?.name ?? ''
  return isOverdue ? `${source}, venció el ${formatDay(maxPaymentDate)}` : source
}

/** Its state in full, for its own screen. */
export function describeStatus({ status, type, isOverdue, maxPaymentDate, paymentDate, paymentMethod }: Transaction): string {
  if (status === 'Planned') return isOverdue ? 'Sin confirmar' : 'Planificado'
  if (status === 'Pending') {
    return isOverdue ? `Venció el ${describeDay(maxPaymentDate)}` : `Por pagar el ${formatDay(maxPaymentDate)}`
  }
  if (status === 'Voided') return 'Anulado'
  if (type === 'Income') return 'Recibido'
  return paymentMethod?.type === 'Credit' && paymentDate ? `Pagado el ${describeDay(paymentDate).replace('Hoy, ', '')}` : 'Pagado'
}
