import type { CurrencyPlan } from '../services/plan.service'

export type PartId = 'fijos' | 'variables' | 'ocasionales' | 'ahorro'

export interface PlanPart {
  id: PartId
  label: string
  planned: number
  actual: number
  color: string
}

export function getParts(plan: CurrencyPlan): PlanPart[] {
  return [
    { id: 'fijos', label: 'Fijos', color: 'var(--color-plan-fijos)', ...plan.fixedExpenses },
    { id: 'variables', label: 'Variables', color: 'var(--color-plan-variables)', ...plan.variableExpenses },
    { id: 'ocasionales', label: 'Ocasionales', color: 'var(--color-plan-ocasionales)', ...plan.occasionalContributions },
    { id: 'ahorro', label: 'Ahorro', color: 'var(--color-plan-ahorro)', ...plan.savings },
  ]
}

export function getPlanned(plan: CurrencyPlan): number {
  return Math.round(getParts(plan).reduce((sum, part) => sum + part.planned, 0) * 100) / 100
}

const PART = { planned: 0, actual: 0 }
/** A month with nothing planned or recorded in that currency. */
export const emptyPlan = (currency: string): CurrencyPlan => ({
  currency,
  available: null,
  income: { planned: null, actual: 0 },
  fixedExpenses: PART,
  variableExpenses: PART,
  occasionalContributions: PART,
  savings: PART,
  unbudgetedSpending: 0,
  occasionalSpending: 0,
})
