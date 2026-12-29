import { z } from 'zod'
import { nameSchema } from '@/shared/lib/name-schema'

export const subcategorySchema = z.object({
  name: nameSchema,
  budgetType: z.enum(['Fixed', 'Variable', 'Occasional']),
})

export const categorySchema = z.object({
  name: nameSchema,
  type: z.enum(['Expense', 'Income']),
  icon: z.string(),
  color: z.string(),
  subcategories: z.array(subcategorySchema),
})

export type SubcategoryForm = z.infer<typeof subcategorySchema>
export type CategoryForm = z.infer<typeof categorySchema>
