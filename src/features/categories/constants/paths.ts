import { generatePath } from 'react-router-dom'
import { CATEGORIES_PATH } from '@/app/layout/nav-items'
import type { CategoryType } from '../services/categories.service'

export const CATEGORY_PATH = `${CATEGORIES_PATH}/:id`
export const NEW_CATEGORY_PATH = `${CATEGORIES_PATH}/nueva`
export const EDIT_CATEGORY_PATH = `${CATEGORY_PATH}/editar`

export const categoryPath = (id: string) => generatePath(CATEGORY_PATH, { id })
export const editCategoryPath = (id: string) => generatePath(EDIT_CATEGORY_PATH, { id })

/** The list of one type. The active expenses are the plain address. */
export function categoriesPath(type: CategoryType, archived: boolean): string {
  const params = new URLSearchParams()
  if (type === 'Income') params.set('tipo', 'ingreso')
  if (archived) params.set('archivadas', 'si')
  return params.size ? `${CATEGORIES_PATH}?${params}` : CATEGORIES_PATH
}
