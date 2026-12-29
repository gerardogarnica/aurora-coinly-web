import { PillGroup } from '@/components/ui/pill-group'
import { BUDGET_TYPES } from '../constants/labels'
import type { BudgetType } from '../services/categories.service'

interface BudgetTypeFieldProps {
  value: BudgetType
  onChange: (value: BudgetType) => void
}

/** How the expense arrives. It decides whether it gets a monthly budget or an annual goal. */
export function BudgetTypeField({ value, onChange }: BudgetTypeFieldProps) {
  return (
    <div>
      <PillGroup label="Tipo de gasto" options={BUDGET_TYPES} value={value} onChange={onChange} size="sm" />
      <p className="mt-2 text-nota text-tinta-suave">{BUDGET_TYPES.find((type) => type.value === value)?.hint}</p>
    </div>
  )
}
