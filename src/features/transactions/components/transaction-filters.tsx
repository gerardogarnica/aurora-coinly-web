import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { CATEGORY_TYPES } from '@/features/categories/constants/labels'
import { useCategories } from '@/features/categories/hooks/use-categories'
import { useMethods, useWallets } from '@/features/wallets/hooks/use-wallets'
import { plural } from '@/shared/lib/plural'
import { NO_FILTERS, type Filters } from '../lib/filters'
import { FilterChips } from './filter-chips'

interface FilterProps {
  filters: Filters
  onChange: (changes: Partial<Filters>) => void
}

/** The filters used the most. On a desktop they are always in sight. */
export function MainFilters({ filters, onChange }: FilterProps) {
  const { data: wallets = [] } = useWallets()
  const { data: methods = [] } = useMethods()

  return (
    <>
      <FilterChips
        label="Tipo"
        allLabel="Todo"
        options={CATEGORY_TYPES}
        value={filters.type}
        // A category belongs to one type: keeping it would leave the list empty.
        onChange={(type) => onChange({ type, categoryId: null })}
      />
      <FilterChips
        label="Cuenta"
        limit={4}
        options={wallets
          .filter((wallet) => !wallet.isArchived || wallet.walletId === filters.walletId)
          .map((wallet) => ({ value: wallet.walletId, label: wallet.name }))}
        value={filters.walletId}
        onChange={(walletId) => onChange({ walletId })}
      />
      <FilterChips
        label="Método de pago"
        limit={4}
        options={methods
          .filter((method) => !method.isArchived || method.paymentMethodId === filters.methodId)
          .map((method) => ({ value: method.paymentMethodId, label: method.name }))}
        value={filters.methodId}
        onChange={(methodId) => onChange({ methodId })}
      />
    </>
  )
}

interface FilterSheetProps extends FilterProps {
  open: boolean
  onClose: () => void
  /** How many transactions pass the filters. */
  count: number
}

/** Every filter. They apply at once, so the button already knows what it will show. */
export function FilterSheet({ open, onClose, count, filters, onChange }: FilterSheetProps) {
  const { data: categories = [] } = useCategories()
  const options = categories.filter(
    (category) =>
      category.categoryId === filters.categoryId ||
      (!category.isArchived && (filters.type === null || category.type === filters.type)),
  )
  const chosen = options.find((category) => category.categoryId === filters.categoryId)

  return (
    <Sheet title="Filtrar" open={open} onClose={onClose}>
      <div className="flex flex-col gap-5">
        <MainFilters filters={filters} onChange={onChange} />
        <details className="group">
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <span className="mb-2 block font-bold">Categoría</span>
            <span className="flex h-12.5 items-center justify-between gap-2 rounded-full border-2 border-borde px-5 font-semibold transition-colors hover:border-tinta">
              {chosen?.name ?? 'Todas las categorías'}
              <ChevronDown aria-hidden="true" size={20} className="transition-transform group-open:rotate-180" />
            </span>
          </summary>
          <div className="mt-3 [&_h3]:sr-only">
            <FilterChips
              label="Categoría"
              allLabel="Todas"
              options={options.map((category) => ({ value: category.categoryId, label: category.name }))}
              value={filters.categoryId}
              onChange={(categoryId) => onChange({ categoryId })}
            />
          </div>
        </details>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
          <input
            type="checkbox"
            checked={filters.voided}
            onChange={(event) => onChange({ voided: event.target.checked })}
            className="size-6 accent-tinta"
          />
          Mostrar anulados
        </label>
        <div className="flex gap-2">
          <Button size="lg" className="h-14" onClick={() => onChange(NO_FILTERS)}>
            Limpiar
          </Button>
          <Button variant="principal" size="lg" className="h-14 min-w-0 flex-1 px-3" onClick={onClose}>
            Ver {plural(count, 'movimiento')}
          </Button>
        </div>
      </div>
    </Sheet>
  )
}
