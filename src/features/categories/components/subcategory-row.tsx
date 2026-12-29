import { useState } from 'react'
import { Archive, ChevronUp, Ellipsis, FolderInput, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { cn } from '@/lib/utils'
import { ConfirmSheet } from '@/shared/components/confirm-sheet'
import { BUDGET_TYPE_LABEL } from '../constants/labels'
import { useCategoryMutation } from '../hooks/use-categories'
import type { SubcategoryForm } from '../schemas/category.schema'
import {
  archiveSubcategory,
  updateSubcategory,
  type Category,
  type Subcategory,
} from '../services/categories.service'
import { MoveSubcategorySheet } from './move-subcategory-sheet'
import { SubcategorySheet } from './subcategory-sheet'

interface SubcategoryRowProps {
  subcategory: Subcategory
  category: Category
  moveTargets: Category[]
  isOpen: boolean
  onToggle: () => void
}

/** A subcategory. Opened, it shows what can be done with it. */
export function SubcategoryRow({ subcategory, category, moveTargets, isOpen, onToggle }: SubcategoryRowProps) {
  const [sheet, setSheet] = useState<'edit' | 'move' | 'archive' | null>(null)
  const { categoryId } = category
  const { subcategoryId, name, budgetType } = subcategory

  const edit = useCategoryMutation((values: SubcategoryForm) =>
    updateSubcategory(categoryId, subcategoryId, {
      name: values.name,
      budgetType: category.type === 'Expense' ? values.budgetType : null,
    }),
  )
  const archive = useCategoryMutation(() => archiveSubcategory(categoryId, subcategoryId))

  const closeSheet = () => {
    setSheet(null)
    edit.reset()
    archive.reset()
  }
  const finish = () => {
    closeSheet()
    onToggle()
  }

  return (
    <li
      className={cn(isOpen ? '-mx-3 my-1 rounded-[1.25rem] border-2 border-tinta px-2.5 pb-3' : 'border-b-2 border-patina-clara')}
    >
      <div className="flex min-h-13.5 items-center gap-2.5">
        <span className="min-w-0 flex-1 font-semibold">{name}</span>
        {budgetType && (
          <span className="rounded-full bg-patina-clara px-2.75 py-1 text-nota font-semibold">
            {BUDGET_TYPE_LABEL[budgetType]}
          </span>
        )}
        <IconButton
          icon={isOpen ? ChevronUp : Ellipsis}
          label={isOpen ? `Cerrar acciones de ${name}` : `Acciones de ${name}`}
          aria-expanded={isOpen}
          onClick={onToggle}
          className={cn(!isOpen && '-mr-2.5')}
        />
      </div>
      {isOpen && (
        <div className="grid grid-cols-3 gap-2">
          <Button className="px-1" onClick={() => setSheet('edit')}>
            <Pencil aria-hidden="true" size={18} className="max-[359px]:hidden" />
            Editar
          </Button>
          <Button className="px-1" onClick={() => setSheet('move')}>
            <FolderInput aria-hidden="true" size={18} className="max-[359px]:hidden" />
            Mover
          </Button>
          <Button className="px-1" onClick={() => setSheet('archive')}>
            <Archive aria-hidden="true" size={18} className="max-[359px]:hidden" />
            Archivar
          </Button>
        </div>
      )}

      {sheet === 'edit' && (
        <SubcategorySheet
          categoryType={category.type}
          subcategory={subcategory}
          onClose={closeSheet}
          onSubmit={(values) => edit.mutate(values, { onSuccess: finish })}
          isPending={edit.isPending}
          error={edit.error}
        />
      )}
      {sheet === 'move' && (
        <MoveSubcategorySheet subcategory={subcategory} from={category} targets={moveTargets} onClose={closeSheet} />
      )}
      <ConfirmSheet
        title={`¿Archivar ${name}?`}
        description="Tus movimientos la conservan y puedes reactivarla después. Si tiene un presupuesto o una meta, este será su último mes."
        confirmLabel="Archivar"
        open={sheet === 'archive'}
        onClose={closeSheet}
        onConfirm={() => archive.mutate(undefined, { onSuccess: finish })}
        isPending={archive.isPending}
        error={archive.error}
      />
    </li>
  )
}
