import { Sheet } from '@/components/ui/sheet'
import { Coin } from '@/shared/components/coin'
import { FormError } from '@/shared/components/form-error'
import { useCategoryMutation } from '../hooks/use-categories'
import { moveSubcategory, type Category, type Subcategory } from '../services/categories.service'

interface MoveSubcategorySheetProps {
  subcategory: Subcategory
  from: Category
  /** The active categories of the same type. */
  targets: Category[]
  onClose: () => void
}

export function MoveSubcategorySheet({ subcategory, from, targets, onClose }: MoveSubcategorySheetProps) {
  const { mutate: move, isPending, error } = useCategoryMutation((targetId: string) =>
    moveSubcategory(from.categoryId, subcategory.subcategoryId, targetId),
  )

  return (
    <Sheet
      title={`Mover ${subcategory.name}`}
      description="Sus movimientos y su presupuesto se van con ella."
      open
      onClose={onClose}
    >
      <FormError error={error} />
      {targets.length === 0 && <p>No tienes otra categoría a la que moverla.</p>}
      <ul>
        {targets.map((target) => (
          <li key={target.categoryId}>
            <button
              type="button"
              disabled={isPending}
              onClick={() => move(target.categoryId, { onSuccess: onClose })}
              className="-mx-2 flex min-h-14 w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 text-left font-semibold transition-colors hover:bg-patina-clara disabled:opacity-55"
            >
              <Coin icon={target.icon} color={target.color} className="size-10" />
              {target.name}
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
