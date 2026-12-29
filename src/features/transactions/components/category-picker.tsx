import { useState } from 'react'
import { ArrowLeft, Check, Plus, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { NEW_CATEGORY_PATH } from '@/features/categories/constants/paths'
import type { Category, Subcategory } from '@/features/categories/services/categories.service'
import { IconButton } from '@/components/ui/icon-button'
import { cn } from '@/lib/utils'
import { Coin } from '@/shared/components/coin'
import { CoinStack } from '@/shared/components/coin-stack'
import { matchesSearch } from '@/shared/lib/search'
import { pickInSight } from '../lib/ranking'

/** With "Ver todas", two rows of four. */
const IN_SIGHT = 7

interface CategoryCoinProps {
  category: Category
  isChosen: boolean
  /** Under the name: the subcategory a search found. */
  detail?: string
  onClick: () => void
}

function CategoryCoin({ category: { name, icon, color }, isChosen, detail, onClick }: CategoryCoinProps) {
  return (
    <button
      type="button"
      aria-pressed={isChosen}
      onClick={onClick}
      className="flex min-w-0 flex-col items-center gap-2 rounded-2xl text-nota leading-[1.15]"
    >
      <span className={cn('relative rounded-full', isChosen && 'shadow-[0_0_0_4px_var(--color-papel),0_0_0_7px_var(--color-tinta)]')}>
        <Coin icon={icon} color={color} className="size-17 max-[359px]:size-14" />
        {isChosen && (
          <span className="absolute -top-1.75 -right-2.25 grid size-6.5 place-items-center rounded-full border-2 border-papel bg-tinta text-papel">
            <Check aria-hidden="true" size={15} strokeWidth={3.4} />
          </span>
        )}
      </span>
      <span className={cn('max-w-full text-balance break-words max-[359px]:text-[0.8125rem]', isChosen ? 'pt-1 font-bold' : 'font-medium')}>
        {name}
        {detail && <span className="block font-normal text-tinta-suave">{detail}</span>}
      </span>
    </button>
  )
}

interface CategoryGridProps {
  /** The most used first. */
  categories: Category[]
  chosen: Category | null
  onChoose: (category: Category) => void
  onSeeAll: () => void
}

/** The coins at hand when recording: the most used, and a pile with the rest. */
export function CategoryGrid({ categories, chosen, onChoose, onSeeAll }: CategoryGridProps) {
  const fitsAll = categories.length <= IN_SIGHT + 1
  const inSight = fitsAll ? categories : pickInSight(categories, chosen, IN_SIGHT)

  return (
    <div role="group" aria-label="Categoría" className="grid grid-cols-4 gap-x-1.5 gap-y-5 max-[359px]:-mx-3 max-[359px]:gap-x-0">
      {inSight.map((category) => (
        <CategoryCoin
          key={category.categoryId}
          category={category}
          isChosen={category === chosen}
          onClick={() => onChoose(category)}
        />
      ))}
      {!fitsAll && (
        <button
          type="button"
          onClick={onSeeAll}
          className="flex flex-col items-center gap-2 rounded-2xl text-nota leading-[1.15] font-bold"
        >
          <CoinStack className="size-17! text-[1.375rem] font-bold max-[359px]:size-14!">
            <span aria-hidden="true">{categories.length}</span>
          </CoinStack>
          Ver todas
        </button>
      )}
    </div>
  )
}

interface AllCategoriesProps {
  title: string
  categories: Category[]
  chosen: Category | null
  /** The subcategory comes when the search found it by its name. */
  onChoose: (category: Category, subcategory?: Subcategory) => void
  onClose: () => void
}

/** Every category, over the form, which keeps what was written. */
export function AllCategories({ title, categories, chosen, onChoose, onClose }: AllCategoriesProps) {
  const [search, setSearch] = useState('')
  const isSearching = search.trim() !== ''

  const found = categories.flatMap((category): { category: Category; subcategory?: Subcategory }[] => {
    if (matchesSearch(search, category.name)) return [{ category }]
    const subcategory = category.subcategories.find((item) => matchesSearch(search, item.name))
    return subcategory ? [{ category, subcategory }] : []
  })

  return (
    <section aria-label={title}>
      <header className="relative mb-6.5 bg-patina">
        <div className="contenedor flex items-center gap-1 pt-3 pb-10">
          <IconButton icon={ArrowLeft} label="Volver" className="-ml-3" onClick={onClose} />
          <h1 className="text-2xl font-extrabold">{title}</h1>
        </div>
        <div className="absolute inset-x-4 bottom-0 mx-auto max-w-xl translate-y-1/2">
          <Search aria-hidden="true" size={22} strokeWidth={2.3} className="absolute top-3.75 left-4.5" />
          <input
            type="search"
            aria-label="Buscar categoría o subcategoría"
            placeholder="Categoría o subcategoría"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-13 w-full rounded-full border-2 border-tinta bg-papel pr-4.5 pl-12.5"
          />
        </div>
      </header>
      <div className="contenedor">
        <div className="mx-auto max-w-xl pt-6">
          {found.length === 0 && (
            <p role="status" className="py-6 text-center text-tinta-suave">
              No tienes una categoría así.
            </p>
          )}
          <div className="grid grid-cols-3 gap-x-1.5 gap-y-6 lg:grid-cols-5">
            {found.map(({ category, subcategory }) => (
              <CategoryCoin
                key={category.categoryId}
                category={category}
                isChosen={!isSearching && category === chosen}
                detail={subcategory?.name}
                onClick={() => onChoose(category, subcategory)}
              />
            ))}
          </div>
          <Link
            to={NEW_CATEGORY_PATH}
            className="mx-auto mt-6 flex min-h-11 w-fit items-center gap-2 font-semibold underline underline-offset-4"
          >
            <Plus aria-hidden="true" size={20} strokeWidth={2.4} />
            Crear categoría
          </Link>
        </div>
      </div>
    </section>
  )
}
