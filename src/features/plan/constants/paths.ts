import { generatePath } from 'react-router-dom'
import { PLAN_PATH } from '@/app/layout/nav-items'
import { today, toMonth } from '@/shared/lib/dates'

export const PLAN_PARAM = { month: 'mes', view: 'ver', subcategory: 'subcategoria', wallet: 'cuenta', currency: 'moneda' }

export type BudgetView = 'fijos' | 'variables' | 'metas'

const BUDGETS_PATH = `${PLAN_PATH}/presupuestos`
const SAVINGS_PATH = `${PLAN_PATH}/ahorro`

/** The current month is the plain address. */
function inMonth(path: string, month: string, params: Record<string, string | undefined> = {}): string {
  const search = new URLSearchParams()
  if (month !== toMonth(today())) search.set(PLAN_PARAM.month, month)
  for (const [name, value] of Object.entries(params)) if (value) search.set(name, value)
  return search.size ? `${path}?${search}` : path
}

export const planPath = (month: string, currency?: string) => inMonth(PLAN_PATH, month, { [PLAN_PARAM.currency]: currency })
export const incomePath = (month: string, currency?: string) =>
  inMonth(`${PLAN_PATH}/ingreso`, month, { [PLAN_PARAM.currency]: currency })

export const budgetsPath = (month: string, view: BudgetView) =>
  inMonth(BUDGETS_PATH, month, { [PLAN_PARAM.view]: view === 'fijos' ? undefined : view })
export const newBudgetPath = (month: string, subcategoryId?: string) =>
  inMonth(`${BUDGETS_PATH}/nuevo`, month, { [PLAN_PARAM.subcategory]: subcategoryId })
export const budgetPath = (id: string, month: string) => inMonth(generatePath(`${BUDGETS_PATH}/:id`, { id }), month)

export const newGoalPath = (month: string, subcategoryId?: string) =>
  inMonth(`${PLAN_PATH}/metas/nueva`, month, { [PLAN_PARAM.subcategory]: subcategoryId })
export const goalPath = (id: string, month: string) => inMonth(generatePath(`${PLAN_PATH}/metas/:id`, { id }), month)

export const savingsPath = (month: string) => inMonth(SAVINGS_PATH, month)
export const newContributionPath = (month: string, walletId?: string) =>
  inMonth(`${SAVINGS_PATH}/nuevo`, month, { [PLAN_PARAM.wallet]: walletId })
export const contributionPath = (id: string, month: string) => inMonth(generatePath(`${SAVINGS_PATH}/:id`, { id }), month)
