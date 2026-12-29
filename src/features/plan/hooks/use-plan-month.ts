import { useSearchParams } from 'react-router-dom'
import { today, toMonth } from '@/shared/lib/dates'
import { PLAN_PARAM } from '../constants/paths'
import { monthLimits } from '../lib/schedule'

/** The month of the address, or the current one when it has none or it isn't one. */
export function usePlanMonth(): string {
  const [searchParams] = useSearchParams()
  const month = searchParams.get(PLAN_PARAM.month) ?? ''
  const { min, max } = monthLimits()
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && month >= min && month <= max ? month : toMonth(today())
}
