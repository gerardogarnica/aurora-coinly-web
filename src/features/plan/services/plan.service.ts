import { apiFetch, apiPath } from '@/shared/api/api-client'
import type { ApiSchemas, ApiShape } from '@/shared/api/api-shape'

type Part = ApiShape<'PlannedPartResponse'>
/** The parts of a month in one currency. `available` is null without an expected income. */
export type CurrencyPlan = Omit<ApiShape<'CurrencyPlanResponse', 'available'>, 'income'> & {
  income: ApiShape<'PlannedIncomeResponse', 'planned'>
  fixedExpenses: Part
  variableExpenses: Part
  occasionalContributions: Part
  savings: Part
}

/** An amount that repeats every month until it changes or ends. The months are days: `2026-12-01`. */
export interface Schedule {
  startMonth: string
  /** With none, it has no end. */
  lastMonth: string | null
  amounts: { fromMonth: string; amount: number }[]
}

export type Purchase = ApiShape<'BudgetPurchaseResponse'>
type PlanCategory = ApiShape<'BudgetCategoryResponse'>

export type BudgetSummary = ApiShape<'BudgetSummaryResponse', 'lastMonth'>
export type CategoryBudgets = Omit<ApiShape<'CategoryBudgetsResponse'>, 'budgets'> & { budgets: BudgetSummary[] }
export type Unbudgeted = ApiShape<'UnbudgetedSpendingResponse'>
export interface MonthlyBudgets {
  month: string
  categories: CategoryBudgets[]
  /** Fixed or variable expenses with no budget in their currency. */
  unbudgeted: Unbudgeted[]
}
export type Budget = Omit<ApiShape<'BudgetResponse'>, keyof Schedule | 'category' | 'purchases'> &
  Schedule & { category: PlanCategory; purchases: Purchase[] }

interface MonthContribution {
  month: string
  amount: number
}
export type AnnualGoalSummary = Omit<ApiShape<'AnnualGoalSummaryResponse', 'lastMonth'>, 'contributions'> & {
  contributions: MonthContribution[]
}
export type AnnualGoal = Omit<ApiShape<'AnnualGoalResponse'>, keyof Schedule | 'category' | 'purchases' | 'contributions'> &
  Schedule & { category: PlanCategory; purchases: Purchase[]; contributions: MonthContribution[] }

export type Contribution = Omit<ApiShape<'SavingsContributionSummaryResponse'>, keyof Schedule | 'wallet'> &
  Schedule & { wallet: ApiShape<'SavingsContributionWalletResponse'> }
export type ExpectedIncome = Omit<ApiShape<'ExpectedIncomeSummaryResponse'>, keyof Schedule> & Schedule

export type BudgetType = ApiSchemas['BudgetType']

/** What a form gives for something new. The months are `2026-12`. */
export interface NewSchedule {
  amount: number
  month: string
  lastMonth: string | null
}

const send = <T = void>(method: 'POST' | 'PUT' | 'DELETE', path: string, body?: object) =>
  apiFetch<T>(path, { method, body: body && JSON.stringify(body) })

/** The API takes months as days and only looks at the year and the month. */
const toApiMonth = (month: string) => `${month}-01`
const inMonth = (path: string, month: string) => `${path}?${new URLSearchParams({ month: toApiMonth(month) })}`
const inYear = (path: string, year: string) => `${path}?${new URLSearchParams({ year })}`
const toApiSchedule = ({ amount, month, lastMonth }: NewSchedule) => ({
  amount,
  startMonth: toApiMonth(month),
  lastMonth: lastMonth && toApiMonth(lastMonth),
})

export const getMonthlyPlan = async (month: string) =>
  (await apiFetch<{ currencies: CurrencyPlan[] }>(inMonth('/plan', month))).currencies

export const getBudgets = (month: string) => apiFetch<MonthlyBudgets>(inMonth('/budgets', month))
export const getBudget = (id: string, month: string) => apiFetch<Budget>(inMonth(apiPath`/budgets/${id}`, month))
export const createBudget = (subcategoryId: string, currencyCode: string, schedule: NewSchedule) =>
  send('POST', '/budgets', { subcategoryId, currencyCode, ...toApiSchedule(schedule) })

export const getAnnualGoals = (year: string) => apiFetch<AnnualGoalSummary[]>(inYear('/annualgoals', year))
export const getAnnualGoal = (id: string, year: string) =>
  apiFetch<AnnualGoal>(inYear(apiPath`/annualgoals/${id}`, year))
export const createAnnualGoal = (subcategoryId: string, currencyCode: string, amount: number, month: string) =>
  send('POST', '/annualgoals', { subcategoryId, currencyCode, amount, startMonth: toApiMonth(month) })
/** This month is the last one it asks for a contribution. */
export const endAnnualGoal = (id: string) => send('PUT', apiPath`/annualgoals/${id}/end`)

export const getContributions = async (month: string) =>
  (await apiFetch<{ contributions: Contribution[] }>(inMonth('/contributions', month))).contributions
export const createContribution = (walletId: string, schedule: NewSchedule) =>
  send('POST', '/contributions', { walletId, ...toApiSchedule(schedule) })

export const getExpectedIncomes = (month: string) => apiFetch<ExpectedIncome[]>(inMonth('/expectedincomes', month))
export const createExpectedIncome = (currencyCode: string, schedule: NewSchedule) =>
  send('POST', '/expectedincomes', { currencyCode, ...toApiSchedule(schedule) })

/** The four of them change the same way. */
export type PlanItemKind = 'budgets' | 'annualgoals' | 'contributions' | 'expectedincomes'

export const changeAmount = (kind: PlanItemKind, id: string, amount: number, month: string) =>
  send('PUT', `/${kind}${apiPath`/${id}/amount`}`, { amount, fromMonth: toApiMonth(month) })
/** Not for the annual goals, which only end now. */
export const setLastMonth = (kind: Exclude<PlanItemKind, 'annualgoals'>, id: string, lastMonth: string | null) =>
  send('PUT', `/${kind}${apiPath`/${id}/lastmonth`}`, { lastMonth: lastMonth && toApiMonth(lastMonth) })
/** Only for what hasn't counted in a past month. */
export const deletePlanItem = (kind: PlanItemKind, id: string) => send('DELETE', `/${kind}${apiPath`/${id}`}`)
