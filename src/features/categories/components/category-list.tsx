import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Coin } from '@/shared/components/coin'
import { plural } from '@/shared/lib/plural'
import { categoryPath } from '../constants/paths'
import type { Category } from '../services/categories.service'

interface CategoryListProps {
  categories: Category[]
  /** The one the address names. */
  selectedId?: string
  /** The one the desktop panel shows: the selected one or, without it, the first. */
  shownId?: string
}

/** Rows on a phone, a tray of coins on a desktop. */
export function CategoryList({ categories, selectedId, shownId }: CategoryListProps) {
  return (
    <ul className="lg:grid lg:grid-cols-[repeat(auto-fill,minmax(7.875rem,1fr))] lg:gap-x-3 lg:gap-y-3.5">
      {categories.map(({ categoryId, name, icon, color, subcategories }) => {
        const count = subcategories.filter((subcategory) => !subcategory.isArchived).length
        const isShown = categoryId === shownId

        return (
          <li key={categoryId}>
            <Link
              to={categoryPath(categoryId)}
              aria-current={categoryId === selectedId ? 'true' : undefined}
              className={cn(
                'flex min-h-12.5 items-center gap-3 lg:h-full lg:flex-col lg:gap-2 lg:rounded-[1.25rem] lg:px-1 lg:py-3 lg:text-center lg:transition-colors',
                isShown ? 'lg:bg-patina-clara' : 'lg:hover:bg-patina-clara/60',
              )}
            >
              <Coin icon={icon} color={color} className="size-10 lg:size-19" />
              <span className={cn('flex-1 leading-tight font-semibold lg:flex-none', isShown && 'lg:font-bold')}>{name}</span>
              <span className="text-nota text-tinta-suave lg:-mt-2">
                <span aria-hidden="true" className="lg:hidden">
                  {count}
                </span>
                <span className="sr-only lg:not-sr-only">{plural(count, 'subcategoría')}</span>
              </span>
              <ChevronRight aria-hidden="true" size={20} className="lg:hidden" />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
