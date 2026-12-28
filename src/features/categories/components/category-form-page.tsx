import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, X } from 'lucide-react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { CATEGORIES_PATH } from '@/app/layout/nav-items'
import { Button } from '@/components/ui/button'
import { PillGroup } from '@/components/ui/pill-group'
import { ColorGrid, IconGrid } from '@/shared/components/choice-grids'
import { Coin } from '@/shared/components/coin'
import { FormError } from '@/shared/components/form-error'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'
import { CATEGORY_TYPES } from '../constants/labels'
import { categoryPath } from '../constants/paths'
import { useCategories, useCategoryMutation } from '../hooks/use-categories'
import { categorySchema, type CategoryForm } from '../schemas/category.schema'
import { createCategory, updateCategory, type Category } from '../services/categories.service'
import { SubcategorySheet } from './subcategory-sheet'

const SUGGESTED_ICONS = [
  'paw-print',
  'baby',
  'gift',
  'dumbbell',
  'book-open',
  'music',
  'camera',
  'bike',
  'coffee',
  'wrench',
  'leaf',
  'gamepad-2',
]

export function NewCategoryPage() {
  const navigate = useNavigate()
  const { mutate: create, isPending, error } = useCategoryMutation(({ subcategories, ...category }: CategoryForm) =>
    createCategory({
      ...category,
      notes: null,
      subcategories: subcategories.map(({ name, budgetType }) => ({
        name,
        budgetType: category.type === 'Expense' ? budgetType : null,
      })),
    }),
  )

  return (
    <CategoryFields
      title="Nueva categoría"
      backTo={CATEGORIES_PATH}
      submitLabel="Crear categoría"
      isPending={isPending}
      error={error}
      onSubmit={(values) => create(values, { onSuccess: (id) => navigate(categoryPath(id), { replace: true }) })}
    />
  )
}

export function EditCategoryPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const query = useCategories()
  const category = query.data?.find((item) => item.categoryId === id)
  const { mutate: update, isPending, error } = useCategoryMutation(({ name, icon, color }: CategoryForm) =>
    // The notes have no field yet, and leaving them out would erase them.
    updateCategory(id, { name, icon, color, notes: category?.notes ?? null }),
  )

  if (query.isError) return <QueryError title="No pudimos cargar la categoría" query={query} />
  if (!query.data) {
    return (
      <div className="contenedor pt-6">
        <ListSkeleton />
      </div>
    )
  }
  // The API doesn't let an archived category change.
  if (!category || category.isArchived) return <Navigate to={categoryPath(id)} replace />

  return (
    <CategoryFields
      key={id}
      category={category}
      title="Editar categoría"
      backTo={categoryPath(id)}
      submitLabel="Guardar cambios"
      isPending={isPending}
      error={error}
      onSubmit={(values) => update(values, { onSuccess: () => navigate(categoryPath(id), { replace: true }) })}
    />
  )
}

interface CategoryFieldsProps {
  /** The one to edit. Its type and its subcategories don't change here. */
  category?: Category
  title: string
  backTo: string
  submitLabel: string
  isPending: boolean
  error: Error | null
  onSubmit: (values: CategoryForm) => void
}

function CategoryFields({ category, title, backTo, submitLabel, isPending, error, onSubmit }: CategoryFieldsProps) {
  const [isAdding, setIsAdding] = useState(false)
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryForm>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? '',
      type: category?.type ?? 'Expense',
      icon: category?.icon ?? SUGGESTED_ICONS[0],
      color: category?.color ?? '#A16207',
      subcategories: [],
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'subcategories' })
  const [type, icon, color] = useWatch({ control, name: ['type', 'icon', 'color'] })

  return (
    <>
      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <PageHeader title={title} back={{ to: backTo, label: 'Cerrar sin guardar', close: true }}>
          <div className="mx-auto mt-2.5 flex max-w-xl items-center gap-4">
            <Coin icon={icon} color={color} ring className="size-22" />
            <div className="min-w-0 flex-1">
              <label htmlFor="category-name" className="text-base">
                Nombre
              </label>
              <input
                id="category-name"
                autoComplete="off"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'category-name-error' : undefined}
                className="h-11.5 w-full border-b-2 border-tinta bg-transparent text-[2rem] font-extrabold tracking-tight focus:border-b-4 focus-visible:outline-none aria-invalid:border-exceso"
                {...register('name')}
              />
              {errors.name && (
                <p id="category-name-error" className="mt-1 text-nota font-semibold text-exceso">
                  {errors.name.message}
                </p>
              )}
            </div>
          </div>
        </PageHeader>

        <div className="contenedor">
          <div className="mx-auto flex max-w-xl flex-col gap-5 pt-4.5">
            {!category && (
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <PillGroup label="Tipo" options={CATEGORY_TYPES} value={field.value} onChange={field.onChange} />
                )}
              />
            )}
            <Controller
              control={control}
              name="color"
              render={({ field }) => <ColorGrid value={field.value} onChange={field.onChange} />}
            />
            <Controller
              control={control}
              name="icon"
              render={({ field }) => (
                <IconGrid value={field.value} onChange={field.onChange} suggested={SUGGESTED_ICONS} />
              )}
            />
            {!category && (
              <fieldset>
                <legend className="mb-2 font-bold">Subcategorías</legend>
                <div className="flex flex-wrap gap-2">
                  {fields.map((field, index) => (
                    <Button key={field.id} aria-label={`Quitar ${field.name}`} onClick={() => remove(index)}>
                      {field.name}
                      <X aria-hidden="true" size={17} strokeWidth={2.4} />
                    </Button>
                  ))}
                  <Button onClick={() => setIsAdding(true)}>
                    <Plus aria-hidden="true" size={18} />
                    Agregar
                  </Button>
                </div>
              </fieldset>
            )}
            <div className="sticky bottom-0 -mx-5 bg-papel px-5 pt-3 pb-5 lg:static lg:mx-0 lg:px-0">
              <FormError error={error} />
              <Button type="submit" variant="principal" size="lg" className="h-14.5 w-full" disabled={isPending}>
                {submitLabel}
              </Button>
            </div>
          </div>
        </div>
      </form>

      {/* Outside the form: React events cross portals, so its submit would send both. */}
      {isAdding && (
        <SubcategorySheet
          categoryType={type}
          takenNames={fields.map((field) => field.name)}
          onClose={() => setIsAdding(false)}
          onSubmit={(values) => {
            append(values)
            setIsAdding(false)
          }}
        />
      )}
    </>
  )
}
