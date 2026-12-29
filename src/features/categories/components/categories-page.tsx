import { Plus } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CATEGORIES_PATH, PROFILE_PATH } from '@/app/layout/nav-items'
import { buttonVariants } from '@/components/ui/button-variants'
import { IconLink } from '@/components/ui/icon-button'
import { PillGroup } from '@/components/ui/pill-group'
import { cn } from '@/lib/utils'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { MessageState } from '@/shared/components/message-state'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'
import { CATEGORY_TYPES } from '../constants/labels'
import { categoriesPath, NEW_CATEGORY_PATH } from '../constants/paths'
import { useCategories } from '../hooks/use-categories'
import type { Category, CategoryType } from '../services/categories.service'
import { CategoryBand, CategoryDetail } from './category-detail'
import { CategoryList } from './category-list'
import { EmptyCategories } from './empty-categories'

/** The list and one category: two screens on a phone, side by side on a desktop. */
export function CategoriesPage() {
  const query = useCategories()

  if (query.data?.length === 0) return <EmptyCategories />
  if (query.data) return <Categories categories={query.data} />

  return (
    <>
      <PageHeader title="Categorías" back={{ to: PROFILE_PATH, label: 'Volver al perfil' }} />
      <div className="contenedor pt-4">
        {query.isError ? <QueryError title="No pudimos cargar tus categorías" query={query} /> : <ListSkeleton rows={10} />}
      </div>
    </>
  )
}

function Categories({ categories }: { categories: Category[] }) {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const selected = categories.find((category) => category.categoryId === id)
  // The open category decides which list goes next to it; without one, the address does.
  const type: CategoryType = selected?.type ?? (searchParams.get('tipo') === 'ingreso' ? 'Income' : 'Expense')
  const showArchived = selected?.isArchived ?? searchParams.has('archivadas')

  const active = categories.filter((category) => !category.isArchived)
  const visible = categories.filter((category) => category.type === type && category.isArchived === showArchived)
  const hasArchived = categories.some((category) => category.type === type && category.isArchived)
  const shown = selected ?? visible[0]

  return (
    <>
      <div className={cn(id && 'hidden lg:block')}>
        <PageHeader
          title="Categorías"
          back={{ to: PROFILE_PATH, label: 'Volver al perfil' }}
          tabs={
            <PillGroup
              label="Tipo"
              outline="ink"
              value={type}
              onChange={(next) => navigate(categoriesPath(next, false), { replace: !id })}
              options={CATEGORY_TYPES.map(({ value, label }) => ({
                value,
                label: `${label} (${active.filter((category) => category.type === value).length})`,
              }))}
            />
          }
          action={
            <>
              <IconLink to={NEW_CATEGORY_PATH} icon={Plus} label="Crear categoría" className="-mr-2.5 lg:hidden" />
              <Link
                to={NEW_CATEGORY_PATH}
                className={cn(buttonVariants({ size: 'lg' }), 'hidden border-tinta text-base lg:inline-flex')}
              >
                <Plus aria-hidden="true" size={19} strokeWidth={2.6} />
                Crear categoría
              </Link>
            </>
          }
        />
      </div>

      {selected && <CategoryBand category={selected} backTo={categoriesPath(type, showArchived)} />}

      <div className="contenedor pt-3 lg:flex lg:gap-16 lg:pt-7">
        <section
          aria-label={showArchived ? 'Categorías archivadas' : 'Tus categorías'}
          className={cn('min-w-0 lg:flex-1', id && 'hidden lg:block')}
        >
          {showArchived && <h2 className="mb-2 text-[1.1875rem] font-bold">Archivadas</h2>}
          {visible.length === 0 ? (
            <MessageState title={showArchived ? 'No tienes categorías archivadas' : 'Aún no tienes de este tipo'} />
          ) : (
            <CategoryList categories={visible} selectedId={id} shownId={shown?.categoryId} />
          )}
          {(hasArchived || showArchived) && (
            <p className="mt-4 text-center lg:text-left">
              <Link
                to={categoriesPath(type, !showArchived)}
                className="inline-block py-2.5 font-semibold underline underline-offset-4"
              >
                {showArchived ? 'Volver a las activas' : 'Ver archivadas'}
              </Link>
            </p>
          )}
        </section>

        <section aria-label={shown?.name} className={cn('min-w-0 pt-1 lg:block lg:w-[26rem] lg:pt-0', !id && 'hidden')}>
          {id && !selected ? (
            <MessageState
              title="Esa categoría ya no existe"
              action={
                <Link to={CATEGORIES_PATH} className={buttonVariants()}>
                  Ver tus categorías
                </Link>
              }
            />
          ) : (
            shown && (
              <CategoryDetail
                key={shown.categoryId}
                category={shown}
                siblings={active.filter((category) => category.type === shown.type)}
              />
            )
          )}
        </section>
      </div>
    </>
  )
}
