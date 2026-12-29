import type { SavingsPurpose } from '../services/wallets.service'

export interface Appearance {
  icon: string
  color: string
}

const DAILY: Appearance = { icon: 'landmark', color: '#3B82F6' }
const SAVINGS: Appearance = { icon: 'piggy-bank', color: '#14B8A6' }

const BY_PURPOSE: Record<SavingsPurpose, Appearance> = {
  EmergencyFund: { icon: 'shield', color: '#F97316' },
  OccasionalExpenses: { icon: 'calendar-days', color: '#F59E0B' },
  SpecificGoal: { icon: 'target', color: '#14B8A6' },
  LongTerm: { icon: 'trending-up', color: '#8B5CF6' },
  General: SAVINGS,
}

/** How a new wallet looks until the person chooses. */
export function getDefaultAppearance(isSavings: boolean, purpose: SavingsPurpose | null): Appearance {
  if (!isSavings) return DAILY
  return purpose ? BY_PURPOSE[purpose] : SAVINGS
}

export const WALLET_ICONS = [
  'landmark',
  'banknote',
  'smartphone',
  'wallet',
  'credit-card',
  'piggy-bank',
  'shield',
  'calendar-days',
  'target',
  'trending-up',
  'plane',
  'house',
]
