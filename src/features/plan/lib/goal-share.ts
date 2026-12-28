import { toMonth } from '@/shared/lib/dates'
import type { AnnualGoal } from '../services/plan.service'

/**
 * What a goal asks for each month when it starts or changes in `month`: what is missing, split
 * between the months left in the year. Rounded down, as the API does; December takes the rest.
 */
export function monthlyShare(missing: number, month: string): number {
  const monthsLeft = 13 - Number(month.slice(5, 7))
  // In cents, and past the noise of the decimals: 0.29 * 100 is 28.999….
  return Math.floor(Math.round(Math.max(missing, 0) * 100) / monthsLeft) / 100
}

/** What will be missing in `month` if the goal is `amount` from then on. `goal` is the one of that year. */
export function missingFrom(goal: Pick<AnnualGoal, 'goal' | 'contributions'>, amount: number, month: string): number {
  // Every January it starts over.
  if (month.endsWith('-01')) return amount
  const stillAsked = goal.contributions
    .filter((contribution) => toMonth(contribution.month) >= month)
    .reduce((sum, contribution) => sum + contribution.amount, 0)
  return amount - goal.goal + stillAsked
}
