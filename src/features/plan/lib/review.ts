import type { Wallet } from '@/features/wallets/services/wallets.service'
import { today, toMonth } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { transferToPath } from '@/features/wallets/constants/paths'
import { budgetPath, newBudgetPath } from '../constants/paths'
import type { Category } from '@/features/categories/services/categories.service'
import type { Contribution, CurrencyPlan, MonthlyBudgets } from '../services/plan.service'

export interface ReviewItem {
  id: string
  name: string
  detail: string
  kind: 'over' | 'unbudgeted' | 'saving'
  icon: string
  color: string
  action: { label: string; to: string }
}

export interface ReviewSources {
  month: string
  plan: CurrencyPlan
  budgets: MonthlyBudgets
  contributions: Contribution[]
  categories: Category[]
  wallets: Wallet[]
}

/** Spending with no budget in its currency. Without a coin when its category isn't loaded. */
export function getUnbudgeted({ month, plan, budgets, categories }: Omit<ReviewSources, 'contributions' | 'wallets'>) {
  return budgets.unbudgeted
    .filter((item) => item.currency === plan.currency)
    .map((item): ReviewItem => {
      const category = categories.find(({ categoryId }) => categoryId === item.categoryId)
      return {
        id: item.subcategoryId,
        name: item.subcategoryName,
        detail: `${formatMoney(item.amount)} sin presupuesto`,
        kind: 'unbudgeted',
        icon: category?.icon ?? '',
        color: category?.color ?? '',
        action: { label: 'Agregar', to: newBudgetPath(month, item.subcategoryId) },
      }
    })
}

/** What needs a decision this month: went over, has no budget or isn't set aside yet. */
export function getReview(sources: ReviewSources): ReviewItem[] {
  const { month, plan, budgets, contributions, wallets } = sources
  const isNow = month === toMonth(today())

  const over = budgets.categories.flatMap(({ icon, color, budgets: items }) =>
    items
      .filter((budget) => budget.currency === plan.currency && budget.remaining < 0)
      .map(
        (budget): ReviewItem => ({
          id: budget.budgetId,
          name: budget.subcategoryName,
          detail: `Te pasaste ${formatMoney(-budget.remaining)}`,
          kind: 'over',
          icon,
          color,
          action: { label: 'Ajustar', to: budgetPath(budget.budgetId, month) },
        }),
      ),
  )

  const toSetAside = contributions
    .filter((item) => item.currency === plan.currency)
    .map(({ wallet, remaining }) => ({ wallet, missing: remaining }))
  // What the goals ask for goes to the account for occasional expenses, if there is one.
  const occasional = wallets.find(
    (wallet) =>
      !wallet.isArchived && wallet.purpose === 'OccasionalExpenses' && wallet.currencyCode === plan.currency,
  )
  const { planned, actual } = plan.occasionalContributions
  if (occasional) toSetAside.push({ wallet: { ...occasional, purpose: 'OccasionalExpenses' }, missing: planned - actual })

  // Money can only be moved today, so in another month there is nothing to do about it.
  const savings = (isNow ? toSetAside : [])
    .filter(({ missing }) => Math.round(missing * 100) > 0)
    .map(
      ({ wallet, missing }): ReviewItem => ({
        id: wallet.walletId,
        name: wallet.name,
        detail: `Faltan ${formatMoney(missing)} por apartar`,
        kind: 'saving',
        icon: wallet.icon,
        color: wallet.color,
        action: { label: 'Apartar', to: transferToPath(wallet.walletId, missing) },
      }),
    )

  return [...over, ...savings, ...getUnbudgeted(sources)]
}
