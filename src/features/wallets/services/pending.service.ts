import { apiFetch } from '@/shared/api/api-client'
import type { ApiShape } from '@/shared/api/api-shape'
import { toDay, today } from '@/shared/lib/dates'

type PendingMethod = ApiShape<'TransactionSummaryPaymentMethodResponse'>

export type PendingTransaction = Omit<
  ApiShape<'TransactionSummaryResponse', 'paymentDate' | 'wallet' | 'notes'>,
  'paymentMethod'
> & { paymentMethod: PendingMethod | null }

/** What was bought on credit and isn't paid yet. The API asks for a period: a year is plenty. */
export function getPendingTransactions(): Promise<PendingTransaction[]> {
  const aYearAgo = new Date()
  aYearAgo.setFullYear(aYearAgo.getFullYear() - 1)
  return apiFetch(`/transactions?${new URLSearchParams({ from: toDay(aYearAgo), to: today(), st: 'Pending' })}`)
}
