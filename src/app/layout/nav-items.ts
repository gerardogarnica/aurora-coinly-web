import { House, List, Target, Wallet, type LucideIcon } from 'lucide-react'
import { HOME_PATH } from '@/shared/lib/return-to'

interface NavItem {
  label: string
  to: string
  icon: LucideIcon
}

export const TRANSACTIONS_PATH = '/movimientos'
export const PLAN_PATH = '/plan'
export const WALLETS_PATH = '/cuentas'

/** The mobile menu. Categories isn't here: on a phone it opens from the profile. */
export const NAV_ITEMS: NavItem[] = [
  { label: 'Inicio', to: HOME_PATH, icon: House },
  { label: 'Movimientos', to: TRANSACTIONS_PATH, icon: List },
  { label: 'Plan', to: PLAN_PATH, icon: Target },
  { label: 'Cuentas', to: WALLETS_PATH, icon: Wallet },
]

export const REGISTER_PATH = '/registrar'
export const CATEGORIES_PATH = '/categorias'
export const PROFILE_PATH = '/perfil'
