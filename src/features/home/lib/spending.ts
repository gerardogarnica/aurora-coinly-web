import type { CategorySpending } from '../services/dashboard.service'

/** The first `limit` and the rest, for a pile. One alone doesn't need a pile. */
export function splitSpending(categories: CategorySpending[], limit: number) {
  if (categories.length <= limit + 1) return { inSight: categories, rest: [] }
  return { inSight: categories.slice(0, limit), rest: categories.slice(limit) }
}
