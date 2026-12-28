import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { TextField } from '@/components/ui/text-field'
import { FormError } from '@/shared/components/form-error'
import { subcategorySchema, type SubcategoryForm } from '../schemas/category.schema'
import type { CategoryType, Subcategory } from '../services/categories.service'
import { BudgetTypeField } from './budget-type-field'

interface SubcategorySheetProps {
  categoryType: CategoryType
  /** The one to edit. Without it, the sheet is for a new one. */
  subcategory?: Subcategory
  /** Names it can't repeat, when the API doesn't know them yet. */
  takenNames?: string[]
  onClose: () => void
  onSubmit: (values: SubcategoryForm) => void
  isPending?: boolean
  error?: Error | null
}

/** Mount it to open it, so each time it starts from the current values. */
export function SubcategorySheet({
  categoryType,
  subcategory,
  takenNames = [],
  onClose,
  onSubmit,
  isPending,
  error,
}: SubcategorySheetProps) {
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SubcategoryForm>({
    resolver: zodResolver(subcategorySchema),
    defaultValues: { name: subcategory?.name ?? '', budgetType: subcategory?.budgetType ?? 'Variable' },
  })
  const budgetType = useWatch({ control, name: 'budgetType' })

  // UpdateSubcategoryHandler.cs: only crossing this line ends the budget or the goal.
  const wasOccasional = subcategory?.budgetType === 'Occasional'
  const endsItsBudget = !!subcategory?.budgetType && wasOccasional !== (budgetType === 'Occasional')

  const submit = (values: SubcategoryForm) => {
    if (takenNames.some((name) => name.toLowerCase() === values.name.toLowerCase())) {
      setError('name', { message: 'Ya agregaste una con ese nombre' })
      return
    }
    onSubmit(values)
  }

  return (
    <Sheet title={subcategory ? 'Editar subcategoría' : 'Nueva subcategoría'} open onClose={onClose}>
      <form noValidate onSubmit={handleSubmit(submit)} className="flex flex-col gap-5">
        <TextField label="Nombre" autoComplete="off" error={errors.name?.message} {...register('name')} />
        {categoryType === 'Expense' && (
          <Controller
            control={control}
            name="budgetType"
            render={({ field }) => <BudgetTypeField value={field.value} onChange={field.onChange} />}
          />
        )}
        {endsItsBudget && (
          <p className="rounded-3xl bg-patina-clara px-5 py-3">
            {wasOccasional
              ? 'Si tiene una meta anual, dejará de contar desde este mes.'
              : 'Si tiene un presupuesto mensual, dejará de contar desde este mes.'}
          </p>
        )}
        <div>
          <FormError error={error} />
          <Button type="submit" variant="principal" size="lg" className="w-full" disabled={isPending}>
            {subcategory ? 'Guardar' : 'Agregar'}
          </Button>
        </div>
      </form>
    </Sheet>
  )
}
