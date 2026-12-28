import type { ReactNode } from 'react'
import { BUDGET_TYPE_LABEL } from '@/features/categories/constants/labels'
import type { Category, Subcategory } from '@/features/categories/services/categories.service'
import { Coin } from '@/shared/components/coin'
import { ChoiceStep } from './choice-step'

interface SubcategoryStepProps {
  title: string
  closeTo: string
  categories: Category[]
  /** Which of the active expenses can be chosen. */
  accepts: (subcategory: Subcategory) => boolean
  /** After its type: what was already spent. */
  describe?: (subcategory: Subcategory) => string
  onChoose: (id: string) => void
  empty: ReactNode
}

export function SubcategoryStep({ title, closeTo, categories, accepts, describe, onChoose, empty }: SubcategoryStepProps) {
  const choices = categories
    .filter((category) => category.type === 'Expense' && !category.isArchived)
    .flatMap(({ name: group, icon, color, subcategories }) =>
      subcategories
        .filter((item) => !item.isArchived && item.budgetType && accepts(item))
        .map((item) => {
          const detail = describe?.(item)
          return {
            id: item.subcategoryId,
            name: item.name,
            group,
            description: `${item.budgetType ? BUDGET_TYPE_LABEL[item.budgetType] : group}${detail ? `, ${detail}` : ` en ${group}`}`,
            leading: <Coin icon={icon} color={color} className="size-10.5" />,
            hasDetail: !!detail,
          }
        }),
    )
    // What already has spending is what most needs it.
    .sort((a, b) => Number(b.hasDetail) - Number(a.hasDetail))

  return (
    <ChoiceStep
      title={title}
      closeTo={closeTo}
      searchLabel="Gasto o categoría"
      choices={choices}
      onChoose={onChoose}
      empty={empty}
    />
  )
}
