import { useState } from 'react'
import { Archive, ArrowLeft, Pencil, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { IconLink } from '@/components/ui/icon-button'
import { Coin } from '@/shared/components/coin'
import { ConfirmSheet } from '@/shared/components/confirm-sheet'
import { FormError } from '@/shared/components/form-error'
import { plural } from '@/shared/lib/plural'
import { CATEGORY_TYPE_LABEL } from '../constants/labels'
import { editCategoryPath } from '../constants/paths'
import { useCategoryMutation } from '../hooks/use-categories'
import { archiveCategory, reactivateCategory, type Category } from '../services/categories.service'
import { ArchivedSubcategories } from './archived-subcategories'
import { NewSubcategoryForm } from './new-subcategory-form'
import { SubcategoryRow } from './subcategory-row'

/** The band with the name of the category. Only on a phone, where the detail is its own screen. */
export function CategoryBand({ category, backTo }: { category: Category; backTo: string }) {
  const count = category.subcategories.filter((subcategory) => !subcategory.isArchived).length

  return (
    <header className="bg-patina px-5 pt-3 pb-6 lg:hidden">
      <div className="flex items-center justify-between">
        <IconLink to={backTo} icon={ArrowLeft} label="Volver a categorías" className="-ml-3" />
        {!category.isArchived && (
          <IconLink
            to={editCategoryPath(category.categoryId)}
            icon={Pencil}
            label="Editar categoría"
            className="-mr-2.5"
          />
        )}
      </div>
      <div className="mt-1 flex items-center gap-4.5">
        <Coin icon={category.icon} color={category.color} ring className="size-22" />
        <div className="min-w-0">
          <h1 className="text-[2.125rem] leading-[1.1] font-extrabold tracking-tight break-words">{category.name}</h1>
          <p className="text-base">
            {CATEGORY_TYPE_LABEL[category.type]}, {plural(count, 'subcategoría')}
          </p>
        </div>
      </div>
    </header>
  )
}

interface CategoryDetailProps {
  category: Category
  /** The active categories of the same type, to move a subcategory to. */
  siblings: Category[]
}

export function CategoryDetail({ category, siblings }: CategoryDetailProps) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [isArchiving, setIsArchiving] = useState(false)
  const archive = useCategoryMutation(() => archiveCategory(category.categoryId))
  const reactivate = useCategoryMutation(() => reactivateCategory(category.categoryId))

  const active = category.subcategories.filter((subcategory) => !subcategory.isArchived)
  const archived = category.subcategories.filter((subcategory) => subcategory.isArchived)

  return (
    <>
      <div className="mb-2 hidden items-center gap-3.5 lg:flex">
        <Coin icon={category.icon} color={category.color} className="size-14" />
        <h2 className="min-w-0 flex-1 text-[1.75rem] leading-tight font-extrabold tracking-tight">{category.name}</h2>
        {!category.isArchived && (
          <Link to={editCategoryPath(category.categoryId)} className={buttonVariants()}>
            <Pencil aria-hidden="true" size={18} />
            Editar
          </Link>
        )}
      </div>

      <h3 className="text-[1.1875rem] font-bold lg:sr-only">Subcategorías</h3>
      {category.isArchived ? (
        <ul>
          {active.length === 0 && <li className="py-2 text-tinta-suave">No tiene subcategorías activas.</li>}
          {active.map((subcategory) => (
            <li key={subcategory.subcategoryId} className="border-b-2 border-patina-clara py-3.5 font-semibold">
              {subcategory.name}
            </li>
          ))}
        </ul>
      ) : (
        <>
          {active.length === 0 && (
            <p className="mt-2 text-tinta-suave">
              Agrega al menos una: tus movimientos se registran en una subcategoría.
            </p>
          )}
          <ul>
            {active.map((subcategory) => (
              <SubcategoryRow
                key={subcategory.subcategoryId}
                subcategory={subcategory}
                category={category}
                moveTargets={siblings.filter((sibling) => sibling.categoryId !== category.categoryId)}
                isOpen={openId === subcategory.subcategoryId}
                onToggle={() => setOpenId((id) => (id === subcategory.subcategoryId ? null : subcategory.subcategoryId))}
              />
            ))}
          </ul>
          <NewSubcategoryForm category={category} />
          <ArchivedSubcategories category={category} subcategories={archived} />
        </>
      )}

      <div className="mt-8">
        {category.isArchived ? (
          <>
            <FormError error={reactivate.error} />
            <p className="mb-2.5 text-nota text-tinta-suave">
              Está archivada: no aparece al registrar un movimiento.
            </p>
            <Button
              variant="principal"
              size="lg"
              className="w-full"
              disabled={reactivate.isPending}
              onClick={() => reactivate.mutate()}
            >
              <RotateCcw aria-hidden="true" size={19} />
              Reactivar categoría
            </Button>
          </>
        ) : (
          <>
            <p className="mb-2.5 text-nota text-tinta-suave">
              Si archivas la categoría, tus movimientos la conservan y puedes reactivarla después.
            </p>
            <Button size="lg" className="w-full text-base" onClick={() => setIsArchiving(true)}>
              <Archive aria-hidden="true" size={18} />
              Archivar categoría
            </Button>
          </>
        )}
      </div>

      <ConfirmSheet
        title={`¿Archivar ${category.name}?`}
        description="Dejará de aparecer al registrar un movimiento. Si alguna de sus subcategorías tiene un presupuesto o una meta, este será su último mes."
        confirmLabel="Archivar"
        open={isArchiving}
        onClose={() => {
          setIsArchiving(false)
          archive.reset()
        }}
        onConfirm={() => archive.mutate(undefined, { onSuccess: () => setIsArchiving(false) })}
        isPending={archive.isPending}
        error={archive.error}
      />
    </>
  )
}
