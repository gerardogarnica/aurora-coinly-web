import { apiFetch } from '@/shared/api/api-client'
import type { ApiShape } from '@/shared/api/api-shape'

type Amount = ApiShape<'DashboardAmountResponse'>
export type CategorySpending = ApiShape<'DashboardCategorySpendingResponse'>
export type DashboardWallet = ApiShape<'DashboardWalletResponse', 'purpose'>

/** Currencies are never added up. `remaining` is `balance`, the everyday accounts, minus `owed`. */
export type CurrencySummary = Omit<ApiShape<'DashboardCurrencyResponse'>, 'categories' | 'debts'> & {
  /** The most spent first, all of them. */
  categories: CategorySpending[]
  /** By payment method, the highest first. */
  debts: ApiShape<'DashboardDebtResponse'>[]
}

export interface CreditPayment {
  kind: 'CreditPayment'
  date: string
  isOverdue: boolean
  amounts: Amount[]
  paymentMethod: ApiShape<'DashboardPaymentMethodResponse'>
}
export interface PlannedMovement {
  kind: 'Planned'
  date: string
  isOverdue: boolean
  amounts: Amount[]
  planned: Omit<ApiShape<'DashboardPlannedResponse'>, 'category'> & {
    category: ApiShape<'DashboardPlannedCategoryResponse'>
  }
}

export interface Dashboard {
  today: string
  /** By code. The API doesn't say which one is the main one. */
  currencies: CurrencySummary[]
  /** Late ones and the next 60 days, by date. */
  upcoming: (CreditPayment | PlannedMovement)[]
  /** The active ones. */
  wallets: DashboardWallet[]
}

export const getDashboard = (today: string) => apiFetch<Dashboard>(`/dashboard?${new URLSearchParams({ today })}`)
