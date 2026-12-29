import type { Category, Subcategory } from '@/features/categories/services/categories.service'
import type { Transaction } from '../services/transactions.service'

/** How many times each category and each subcategory was used. Their ids never collide. */
export function countUses(transactions: Transaction[]): Map<string, number> {
  const uses = new Map<string, number>()
  for (const { categoryId, subcategoryId } of transactions.map((transaction) => transaction.category)) {
    for (const id of [categoryId, subcategoryId]) uses.set(id, (uses.get(id) ?? 0) + 1)
  }
  return uses
}

/** The most used first. The rest keep their order, so a new person sees the catalog's. */
export function rankCategories(categories: Category[], uses: Map<string, number>): Category[] {
  return categories.toSorted((a, b) => (uses.get(b.categoryId) ?? 0) - (uses.get(a.categoryId) ?? 0))
}

export function rankSubcategories(subcategories: Subcategory[], uses: Map<string, number>): Subcategory[] {
  return subcategories.toSorted((a, b) => (uses.get(b.subcategoryId) ?? 0) - (uses.get(a.subcategoryId) ?? 0))
}

/** The ones in sight. The chosen one is always among them, even if it is rarely used. */
export function pickInSight(ranked: Category[], chosen: Category | null, limit: number): Category[] {
  const top = ranked.slice(0, limit)
  return !chosen || top.includes(chosen) ? top : [chosen, ...top.slice(0, limit - 1)]
}
