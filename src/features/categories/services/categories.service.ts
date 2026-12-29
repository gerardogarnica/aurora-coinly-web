import { apiFetch, apiPath } from '@/shared/api/api-client'
import type { ApiSchemas, ApiShape } from '@/shared/api/api-shape'

export type CategoryType = ApiSchemas['TransactionType']
export type BudgetType = ApiSchemas['BudgetType']

/** `budgetType` is null only in the subcategories of an income category. */
export type Subcategory = ApiShape<'SubcategorySummaryResponse', 'budgetType'>
export type Category = Omit<ApiShape<'CategorySummaryResponse', 'notes'>, 'subcategories'> & {
  subcategories: Subcategory[]
}

export interface SubcategoryInput {
  name: string
  budgetType: BudgetType | null
}

export type CategoryUpdate = ApiShape<'UpdateCategoryRequest', 'notes'>
export type NewCategory = Omit<ApiShape<'CreateCategoryRequest', 'notes'>, 'subcategories'> & {
  subcategories: SubcategoryInput[]
}

const send = <T = void>(method: 'POST' | 'PUT', path: string, body?: object) =>
  apiFetch<T>(path, { method, body: body && JSON.stringify(body) })

export const getCategories = () => apiFetch<Category[]>('/categories?archived=true')
export const loadCatalog = () => send('POST', '/categories/catalog')

/** Resolves to the id of the new category. */
export const createCategory = (category: NewCategory) => send<string>('POST', '/categories', category)
export const updateCategory = (id: string, category: CategoryUpdate) =>
  send('PUT', apiPath`/categories/${id}`, category)
export const archiveCategory = (id: string) => send('PUT', apiPath`/categories/${id}/archive`)
export const reactivateCategory = (id: string) => send('PUT', apiPath`/categories/${id}/reactivate`)

export const createSubcategory = (categoryId: string, subcategory: SubcategoryInput) =>
  send('POST', apiPath`/categories/${categoryId}/subcategories`, subcategory)
export const updateSubcategory = (categoryId: string, id: string, subcategory: SubcategoryInput) =>
  send('PUT', apiPath`/categories/${categoryId}/subcategories/${id}`, subcategory)
export const moveSubcategory = (categoryId: string, id: string, targetCategoryId: string) =>
  send('PUT', apiPath`/categories/${categoryId}/subcategories/${id}/move`, { targetCategoryId })
export const archiveSubcategory = (categoryId: string, id: string) =>
  send('PUT', apiPath`/categories/${categoryId}/subcategories/${id}/archive`)
export const reactivateSubcategory = (categoryId: string, id: string) =>
  send('PUT', apiPath`/categories/${categoryId}/subcategories/${id}/reactivate`)
