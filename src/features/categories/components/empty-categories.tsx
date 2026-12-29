import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PROFILE_PATH } from '@/app/layout/nav-items'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { IconLink } from '@/components/ui/icon-button'
import { cn } from '@/lib/utils'
import { CoinPile, type PiledCoin } from '@/shared/components/coin-pile'
import { FormError } from '@/shared/components/form-error'
import { NEW_CATEGORY_PATH } from '../constants/paths'
import { useCategoryMutation } from '../hooks/use-categories'
import { loadCatalog } from '../services/categories.service'

/** The 13 expense categories of the starter catalog. */
const COINS: PiledCoin[] = [
  { icon: 'shopping-cart', color: '#22C55E', left: 118, top: 6, size: 150 },
  { icon: 'house', color: '#6366F1', left: 26, top: 0, size: 96 },
  { icon: 'utensils', color: '#F97316', left: 250, top: 16, size: 104 },
  { icon: 'car', color: '#3B82F6', left: 14, top: 88, size: 88 },
  { icon: 'plug', color: '#F59E0B', left: 94, top: 134, size: 100 },
  { icon: 'shopping-bag', color: '#EC4899', left: 192, top: 144, size: 112 },
  { icon: 'heart-pulse', color: '#EF4444', left: 290, top: 122, size: 84 },
  { icon: 'plane', color: '#14B8A6', left: 28, top: 180, size: 76 },
  { icon: 'graduation-cap', color: '#0EA5E9', left: 152, top: 234, size: 70 },
  { icon: 'smartphone', color: '#8B5CF6', left: 224, top: 252, size: 78 },
  { icon: 'landmark', color: '#64748B', left: 92, top: 240, size: 62 },
  { icon: 'briefcase', color: '#A16207', left: 300, top: 204, size: 66 },
  { icon: 'ellipsis', color: '#78716C', left: 44, top: 258, size: 50 },
]

/** Nobody starts from a blank list: the API brings a catalog, loadable only at the beginning. */
export function EmptyCategories() {
  const { mutate: load, isPending, error } = useCategoryMutation(loadCatalog)

  return (
    <div className="lg:contenedor lg:grid lg:grid-cols-2 lg:items-center lg:gap-16 lg:pt-10">
      <div className="bg-patina px-5 pt-3 pb-5 lg:rounded-[2rem] lg:p-10">
        <div className="flex min-h-11 items-center gap-1 lg:hidden">
          <IconLink to={PROFILE_PATH} icon={ArrowLeft} label="Volver al perfil" className="-ml-3" />
          <span className="text-xl font-bold">Categorías</span>
        </div>
        <CoinPile coins={COINS} width={390} height={332} className="mx-auto w-full max-w-md" />
      </div>
      <div className="px-6 pt-7 lg:px-0">
        <h1 className="text-[2rem] leading-[1.1] font-extrabold tracking-tight lg:text-5xl">
          Empieza con las categorías ya puestas
        </h1>
        <p className="mt-3 max-w-md text-lg">
          Te damos 13 de gasto y 3 de ingreso, con sus subcategorías. Luego cambias, mueves o archivas las que quieras.
        </p>
        <div className="mt-8 flex max-w-md flex-col gap-2.5">
          <FormError error={error} />
          <Button variant="principal" size="lg" className="h-14.5" disabled={isPending} onClick={() => load()}>
            {isPending ? 'Cargando el catálogo…' : 'Usar el catálogo sugerido'}
          </Button>
          <Link to={NEW_CATEGORY_PATH} className={cn(buttonVariants({ size: 'lg' }))}>
            Crear la primera yo
          </Link>
          <p className="mt-1 text-center text-nota text-tinta-suave">
            El catálogo solo se puede cargar si aún no tienes categorías.
          </p>
        </div>
      </div>
    </div>
  )
}
