import { generatePath } from 'react-router-dom'
import { TRANSACTIONS_PATH } from '@/app/layout/nav-items'
import { today, toMonth } from '@/shared/lib/dates'
import { FILTER_PARAM } from '../lib/filters'

export const transactionPath = (id: string) => generatePath(`${TRANSACTIONS_PATH}/:id`, { id })
export const editTransactionPath = (id: string) => `${transactionPath(id)}/editar`
export const confirmTransactionPath = (id: string) => `${transactionPath(id)}/confirmar`

export const PAY_PARAM = { method: 'metodo', transaction: 'movimiento' }

/** Pays what a credit method owes or, with a transaction, starts with only that one checked. */
export function payPath(methodId: string, transactionId?: string): string {
  const params = new URLSearchParams({ [PAY_PARAM.method]: methodId })
  if (transactionId) params.set(PAY_PARAM.transaction, transactionId)
  return `${TRANSACTIONS_PATH}/pagar?${params}`
}

/** This month's transactions of a category. */
export const categoryListPath = (categoryId: string) =>
  `${TRANSACTIONS_PATH}?${new URLSearchParams({ [FILTER_PARAM.categoryId]: categoryId })}`

/** The list of the month a day belongs to. This month is the plain address. */
export function listPathFor(day: string): string {
  const month = toMonth(day)
  if (month === toMonth(today())) return TRANSACTIONS_PATH
  return `${TRANSACTIONS_PATH}?${new URLSearchParams({ [FILTER_PARAM.month]: month })}`
}
