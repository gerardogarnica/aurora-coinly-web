import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Flag, SlidersHorizontal, Undo2, type LucideIcon } from 'lucide-react'
import type { PaymentMethod } from '../services/methods.service'
import type { SavingsPurpose, WalletOperation, WalletType } from '../services/wallets.service'

export const WALLET_TYPES: { value: WalletType; label: string }[] = [
  { value: 'Daily', label: 'Día a día' },
  { value: 'Savings', label: 'Ahorro' },
]

export const METHOD_TYPES: { value: PaymentMethod['type']; label: string }[] = [
  { value: 'Immediate', label: 'De contado' },
  { value: 'Credit', label: 'Crédito' },
]

export const PURPOSE_LABEL: Record<SavingsPurpose, string> = {
  EmergencyFund: 'Emergencias',
  OccasionalExpenses: 'Gastos ocasionales',
  SpecificGoal: 'Meta concreta',
  LongTerm: 'Largo plazo',
  General: 'Ahorro general',
}

export const OPERATION: Record<WalletOperation['type'], { label: string; icon: LucideIcon }> = {
  InitialBalance: { label: 'Saldo inicial', icon: Flag },
  Income: { label: 'Ingreso', icon: ArrowDownLeft },
  Expense: { label: 'Gasto', icon: ArrowUpRight },
  Transfer: { label: 'Transferencia', icon: ArrowLeftRight },
  Adjustment: { label: 'Ajuste de saldo', icon: SlidersHorizontal },
  Voided: { label: 'Movimiento anulado', icon: Undo2 },
  PaymentUndone: { label: 'Pago deshecho', icon: Undo2 },
}

/** A credit method has no wallet to take its icon and color from. */
export const CREDIT_BOX = { icon: 'credit-card', color: '#FFD766' }
