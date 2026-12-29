import type { BudgetType, CategoryType } from '../services/categories.service'

export const CATEGORY_TYPES: { value: CategoryType; label: string }[] = [
  { value: 'Expense', label: 'Gasto' },
  { value: 'Income', label: 'Ingreso' },
]

export const CATEGORY_TYPE_LABEL: Record<CategoryType, string> = { Expense: 'Gasto', Income: 'Ingreso' }

export const BUDGET_TYPES: { value: BudgetType; label: string; hint: string }[] = [
  { value: 'Fixed', label: 'Fijo', hint: 'Llega cada mes por casi lo mismo, como el arriendo.' },
  { value: 'Variable', label: 'Variable', hint: 'Llega cada mes, pero el monto cambia, como el supermercado.' },
  { value: 'Occasional', label: 'Ocasional', hint: 'Llega de vez en cuando, como la matrícula o un viaje.' },
]

export const BUDGET_TYPE_LABEL: Record<BudgetType, string> = {
  Fixed: 'Fijo',
  Variable: 'Variable',
  Occasional: 'Ocasional',
}
