import { apiFetch, apiPath } from '@/shared/api/api-client'
import type { ApiSchemas, ApiShape } from '@/shared/api/api-shape'
import { addDays, dayBefore, monthRange, today, toMonth } from '@/shared/lib/dates'

export type TransactionType = ApiSchemas['TransactionType']
export type TransactionStatus = ApiSchemas['TransactionStatus']

/**
 * `wallet` is the one the money came out of or into, so a pending expense has none. An income has no
 * payment method. A planned one can have neither.
 */
export type Transaction = Omit<
  ApiShape<'TransactionSummaryResponse', 'paymentDate' | 'notes'>,
  'category' | 'paymentMethod' | 'wallet'
> & {
  category: ApiShape<'TransactionSummaryCategoryResponse'>
  paymentMethod: ApiShape<'TransactionSummaryPaymentMethodResponse'> | null
  wallet: ApiShape<'TransactionSummaryWalletResponse'> | null
}

type Optional = 'paymentMethodId' | 'walletId' | 'notes'
export type NewTransaction = ApiShape<'CreateTransactionRequest', Optional>
export type TransactionUpdate = ApiShape<'UpdateTransactionRequest', Optional>
export type Confirmation = ApiShape<'ConfirmTransactionRequest', 'paymentMethodId' | 'walletId'>
export type Payment = ApiShape<'PayTransactionRequest'>

const send = <T = void>(method: 'POST' | 'PUT', path: string, body: object) =>
  apiFetch<T>(path, { method, body: JSON.stringify(body) })

/** The API always wants a period. Voided ones only come when `status` asks for them. */
function getTransactions(from: string, to: string, status?: TransactionStatus): Promise<Transaction[]> {
  const params = new URLSearchParams({ from, to, today: today() })
  if (status) params.set('st', status)
  return apiFetch(`/transactions?${params}`)
}

const A_YEAR = 365
const RECENT_DAYS = 90
const UPCOMING_DAYS = 60

export function getMonthTransactions(month: string, status?: TransactionStatus): Promise<Transaction[]> {
  const { from, to } = monthRange(month)
  return getTransactions(from, to, status)
}
/** What was bought on credit and isn't paid yet. A year back is plenty. */
export const getPendingTransactions = () => getTransactions(addDays(today(), -A_YEAR), today(), 'Pending')
export const getRecentTransactions = () => getTransactions(addDays(today(), -RECENT_DAYS), today())
/** `year` is `2026`. */
export const getYearTransactions = (year: string) => getTransactions(`${year}-01-01`, `${year}-12-31`)
export function getOverduePlans(): Promise<Transaction[]> {
  const lastDay = dayBefore(monthRange(toMonth(today())).from)
  return getTransactions(addDays(lastDay, -A_YEAR), lastDay, 'Planned')
}
/** Late ones too. It looks past this month: on the 30th, what comes is already in the next one. */
export const getUpcomingPlans = () =>
  getTransactions(addDays(today(), -A_YEAR), addDays(today(), UPCOMING_DAYS), 'Planned')

export const getTransaction = (id: string) =>
  apiFetch<Transaction>(`${apiPath`/transactions/${id}`}?${new URLSearchParams({ today: today() })}`)

export const createTransaction = (transaction: NewTransaction) => send<string>('POST', '/transactions', transaction)
export const planTransaction = (transaction: NewTransaction) =>
  send<string>('POST', '/transactions/planned', transaction)
export const updateTransaction = (id: string, transaction: TransactionUpdate) =>
  send('PUT', apiPath`/transactions/${id}`, transaction)
export const confirmTransaction = (id: string, confirmation: Confirmation) =>
  send('PUT', apiPath`/transactions/${id}/confirm`, confirmation)
export const payTransactions = (payment: Payment) => send('PUT', '/transactions/pay', payment)
export const undoPayment = (id: string) =>
  send('PUT', apiPath`/transactions/${id}/undopayment`, { undoneOn: today() })
export const voidTransaction = (id: string) => send('PUT', apiPath`/transactions/${id}/void`, { voidedOn: today() })
/** Deletes a planned one for good: it never happened. */
export const discardTransaction = (id: string) => apiFetch<void>(apiPath`/transactions/${id}`, { method: 'DELETE' })
