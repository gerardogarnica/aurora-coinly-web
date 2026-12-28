import { today, toMonth } from '@/shared/lib/dates'
import { matchesSearch } from '@/shared/lib/search'
import type { Transaction, TransactionStatus, TransactionType } from '../services/transactions.service'

/** The filters live in the address, so going back from a transaction finds the same list. */
export interface Filters {
  /** `2026-12`. */
  month: string
  status: TransactionStatus | null
  type: TransactionType | null
  walletId: string | null
  methodId: string | null
  categoryId: string | null
  /** Shows the voided ones too. */
  voided: boolean
  search: string
}

export const FILTER_PARAM: Record<keyof Filters, string> = {
  month: 'mes',
  status: 'estado',
  type: 'tipo',
  walletId: 'cuenta',
  methodId: 'metodo',
  categoryId: 'categoria',
  voided: 'anulados',
  search: 'buscar',
}

const STATUSES: Record<string, TransactionStatus> = { planificado: 'Planned', 'por-pagar': 'Pending', pagado: 'Paid' }
const TYPES: Record<string, TransactionType> = { gasto: 'Expense', ingreso: 'Income' }

const findKey = (values: Record<string, string>, value: string) =>
  Object.keys(values).find((key) => values[key] === value) ?? null

export function readFilters(params: URLSearchParams): Filters {
  const month = params.get(FILTER_PARAM.month) ?? ''

  return {
    month: /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : toMonth(today()),
    status: STATUSES[params.get(FILTER_PARAM.status) ?? ''] ?? null,
    type: TYPES[params.get(FILTER_PARAM.type) ?? ''] ?? null,
    walletId: params.get(FILTER_PARAM.walletId),
    methodId: params.get(FILTER_PARAM.methodId),
    categoryId: params.get(FILTER_PARAM.categoryId),
    voided: params.has(FILTER_PARAM.voided),
    search: params.get(FILTER_PARAM.search) ?? '',
  }
}

/** The address with some filters changed. `null`, `false` and `''` take a filter away. */
export function writeFilters(params: URLSearchParams, changes: Partial<Filters>): URLSearchParams {
  const next = new URLSearchParams(params)
  for (const [name, value] of Object.entries(changes) as [keyof Filters, string | boolean | null][]) {
    const text =
      name === 'status'
        ? findKey(STATUSES, String(value))
        : name === 'type'
          ? findKey(TYPES, String(value))
          : name === 'month' && value === toMonth(today())
            ? null
            : value === true
              ? '1'
              : value
    if (text) next.set(FILTER_PARAM[name], text)
    else next.delete(FILTER_PARAM[name])
  }
  return next
}

/** The ones behind the "Filtrar" button. The month, the state and the search are always in sight. */
export const NO_FILTERS = { type: null, walletId: null, methodId: null, categoryId: null, voided: false }

export function countFilters({ type, walletId, methodId, categoryId, voided }: Filters): number {
  return [type, walletId, methodId, categoryId, voided].filter(Boolean).length
}

export function matchesFilters(transaction: Transaction, filters: Filters): boolean {
  const { category, paymentMethod, wallet } = transaction
  return (
    (filters.status === null || transaction.status === filters.status) &&
    (filters.type === null || transaction.type === filters.type) &&
    (filters.walletId === null || wallet?.walletId === filters.walletId) &&
    (filters.methodId === null || paymentMethod?.paymentMethodId === filters.methodId) &&
    (filters.categoryId === null || category.categoryId === filters.categoryId) &&
    matchesSearch(
      filters.search,
      transaction.description,
      category.categoryName,
      category.subcategoryName,
      transaction.notes,
    )
  )
}
