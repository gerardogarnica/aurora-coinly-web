import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { FormError } from '@/shared/components/form-error'
import { useCategoryMutation } from '../hooks/use-categories'
import { subcategorySchema, type SubcategoryForm } from '../schemas/category.schema'
import { createSubcategory, type Category } from '../services/categories.service'
import { BudgetTypeField } from './budget-type-field'

/** Adds subcategories one after another, without leaving the list. */
export function NewSubcategoryForm({ category }: { category: Category }) {
  const isExpense = category.type === 'Expense'
  const { mutate: create, isPending, error } = useCategoryMutation(({ name, budgetType }: SubcategoryForm) =>
    createSubcategory(category.categoryId, { name, budgetType: isExpense ? budgetType : null }),
  )
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SubcategoryForm>({
    resolver: zodResolver(subcategorySchema),
    defaultValues: { name: '', budgetType: 'Variable' },
  })
  const name = useWatch({ control, name: 'name' })

  return (
    <form
      noValidate
      aria-label="Nueva subcategoría"
      onSubmit={handleSubmit((values) => create(values, { onSuccess: () => reset() }))}
      className="mt-3.5 flex flex-col gap-3"
    >
      <div className="flex gap-2">
        <input
          aria-label="Nombre de la nueva subcategoría"
          aria-invalid={!!errors.name}
          placeholder="Nueva subcategoría"
          autoComplete="off"
          className="h-12.5 min-w-0 flex-1 rounded-full border-2 border-borde px-4.5 transition-colors hover:border-tinta-suave aria-invalid:border-exceso"
          {...register('name')}
        />
        <Button type="submit" variant="principal" className="h-12.5" disabled={isPending}>
          Agregar
        </Button>
      </div>
      {errors.name && <p className="text-nota font-semibold text-exceso">{errors.name.message}</p>}
      {isExpense && name.trim() !== '' && (
        <Controller
          control={control}
          name="budgetType"
          render={({ field }) => <BudgetTypeField value={field.value} onChange={field.onChange} />}
        />
      )}
      <FormError error={error} />
    </form>
  )
}
