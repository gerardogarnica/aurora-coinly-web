import { addMonths, formatMonth, formatMonthName, today, toMonth } from '@/shared/lib/dates'
import type { Schedule } from '../services/plan.service'

/** The API takes months from five years ago to five years ahead. */
const YEARS = 5
export function monthLimits(): { min: string; max: string } {
  const year = Number(today().slice(0, 4))
  return { min: `${year - YEARS}-01`, max: `${year + YEARS}-12` }
}

/** What it is worth in a month: its last change until then. */
export function amountIn({ amounts }: Pick<Schedule, 'amounts'>, month: string): number {
  const changes = [...amounts].sort((a, b) => a.fromMonth.localeCompare(b.fromMonth))
  return (changes.findLast((change) => toMonth(change.fromMonth) <= month) ?? changes[0]).amount
}

/** The next change that is already set after a month. It stays when an earlier one is added. */
export function changeAfter({ amounts }: Pick<Schedule, 'amounts'>, month: string) {
  return [...amounts]
    .sort((a, b) => a.fromMonth.localeCompare(b.fromMonth))
    .find((change) => toMonth(change.fromMonth) > month)
}

export function hasEnded({ lastMonth }: Pick<Schedule, 'lastMonth'>): boolean {
  return lastMonth !== null && toMonth(lastMonth) < toMonth(today())
}

/** It never counted in a past month, so it can be deleted instead of ended. */
export function isRecent({ startMonth }: Pick<Schedule, 'startMonth'>): boolean {
  return toMonth(startMonth) >= toMonth(today())
}

/**
 * The months a change can start in: this one, the next one and the one being looked at. Past ones
 * can't change. `lastMonth` is `2026-12`, as chosen in the form.
 */
export function startChoices(viewed: string, startMonth?: string, lastMonth?: string | null): string[] {
  const now = toMonth(today())
  const first = startMonth && toMonth(startMonth) > now ? toMonth(startMonth) : now
  return [...new Set([first, addMonths(first, 1), viewed])]
    .filter((month) => month >= first && (!lastMonth || month <= lastMonth))
    .sort()
}

/** `Enero` for the months within a year from now, where the name is enough, and `Enero de 2028` for the rest. */
export function nameMonth(month: string): string {
  const now = toMonth(today())
  return month >= now && month < addMonths(now, 12) ? formatMonthName(month) : formatMonth(month)
}
