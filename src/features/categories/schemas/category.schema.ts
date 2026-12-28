import { z } from 'zod'

/** `Category.MaxNameLength` and `Subcategory.MaxNameLength` in the API. */
const MAX_NAME = 100

const name = z
  .string()
  .trim()
  .min(1, 'Escribe un nombre')
  .max(MAX_NAME, `Usa como máximo ${MAX_NAME} letras`)

export const subcategorySchema = z.object({
  name,
  budgetType: z.enum(['Fixed', 'Variable', 'Occasional']),
})

export const categorySchema = z.object({
  name,
  type: z.enum(['Expense', 'Income']),
  icon: z.string(),
  color: z.string(),
  subcategories: z.array(subcategorySchema),
})

export type SubcategoryForm = z.infer<typeof subcategorySchema>
export type CategoryForm = z.infer<typeof categorySchema>
