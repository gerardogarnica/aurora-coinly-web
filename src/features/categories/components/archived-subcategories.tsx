import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FormError } from '@/shared/components/form-error'
import { useCategoryMutation } from '../hooks/use-categories'
import { reactivateSubcategory, type Category, type Subcategory } from '../services/categories.service'

interface ArchivedSubcategoriesProps {
  category: Category
  subcategories: Subcategory[]
}

export function ArchivedSubcategories({ category, subcategories }: ArchivedSubcategoriesProps) {
  const reactivate = useCategoryMutation((id: string) => reactivateSubcategory(category.categoryId, id))
  if (subcategories.length === 0) return null

  return (
    <details className="group mt-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-semibold [&::-webkit-details-marker]:hidden">
        Archivadas ({subcategories.length})
        <ChevronDown aria-hidden="true" size={20} className="transition-transform group-open:rotate-180" />
      </summary>
      <FormError error={reactivate.error} />
      <ul>
        {subcategories.map(({ subcategoryId, name }) => (
          <li key={subcategoryId} className="flex min-h-13.5 items-center gap-2.5 border-b-2 border-patina-clara">
            <span className="min-w-0 flex-1 text-tinta-suave">{name}</span>
            <Button
              aria-label={`Reactivar ${name}`}
              disabled={reactivate.isPending}
              onClick={() => reactivate.mutate(subcategoryId)}
            >
              Reactivar
            </Button>
          </li>
        ))}
      </ul>
    </details>
  )
}
