import type { Category } from '@/features/categories/services/categories.service'
import { formatMoney } from '@/shared/lib/money'
import { toMonth } from '@/shared/lib/dates'
import { budgetPath, goalPath } from '../constants/paths'
import type { AnnualGoalSummary, BudgetType, MonthlyBudgets } from '../services/plan.service'

/** The budgets of one type as rows, by category. */
export function toBudgetGroups({ categories }: MonthlyBudgets, type: BudgetType, month: string) {
  return categories
    .map(({ categoryId, icon, color, budgets }) => ({
      id: categoryId,
      items: budgets
        .filter((budget) => budget.budgetType === type)
        .map(({ budgetId, subcategoryName, spent, amount, remaining, currency }) => ({
          id: budgetId,
          name: subcategoryName,
          to: budgetPath(budgetId, month),
          ...{ icon, color, spent, amount, remaining, currency },
        })),
    }))
    .filter((group) => group.items.length > 0)
}

export function contributionIn(goal: Pick<AnnualGoalSummary, 'contributions'>, month: string): number {
  return goal.contributions.find((contribution) => toMonth(contribution.month) === month)?.amount ?? 0
}

/** The goals of a year as rows. The API gives them without the coin of their category. */
export function toGoalGroups(goals: AnnualGoalSummary[], categories: Category[], month: string) {
  return goals.map((goal) => {
    const category = categories.find((item) => item.categoryId === goal.categoryId)
    const contribution = contributionIn(goal, month)
    const { annualGoalId, subcategoryName, spent, goal: amount, remaining, currency } = goal
    return {
      id: annualGoalId,
      items: [
        {
          id: annualGoalId,
          name: subcategoryName,
          icon: category?.icon ?? '',
          color: category?.color ?? '',
          to: goalPath(annualGoalId, month),
          detail: ` al año${contribution > 0 ? `, ${formatMoney(contribution)} al mes` : ''}`,
          ...{ spent, amount, remaining, currency },
        },
      ],
    }
  })
}
