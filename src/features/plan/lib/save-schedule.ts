import { toMonth } from '@/shared/lib/dates'
import { changeAmount, setLastMonth, type NewSchedule, type PlanItemKind, type Schedule } from '../services/plan.service'
import { amountIn } from './schedule'

/** Sends only what changed. The last month goes first: the new amount may start after the old one. */
export async function saveSchedule(
  kind: Exclude<PlanItemKind, 'annualgoals'>,
  id: string,
  current: Schedule,
  { amount, month, lastMonth }: NewSchedule,
): Promise<void> {
  if (lastMonth !== (current.lastMonth && toMonth(current.lastMonth))) await setLastMonth(kind, id, lastMonth)
  if (amount !== amountIn(current, month)) await changeAmount(kind, id, amount, month)
}
