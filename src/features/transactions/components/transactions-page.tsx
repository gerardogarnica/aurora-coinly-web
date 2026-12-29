import { useState } from 'react'
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { REGISTER_PATH } from '@/app/layout/nav-items'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { IconButton } from '@/components/ui/icon-button'
import { cn } from '@/lib/utils'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { MessageState } from '@/shared/components/message-state'
import { MonthSheet } from '@/shared/components/month-sheet'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'
import { formatMonth, today, toMonth } from '@/shared/lib/dates'
import { useFilters } from '../hooks/use-filters'
import { useMonthTransactions, useOverduePlans, useVoidedTransactions } from '../hooks/use-transactions'
import { countFilters, matchesFilters, NO_FILTERS, type Filters } from '../lib/filters'
import { groupTransactions } from '../lib/group'
import { StatusFilter } from './status-filter'
import { TransactionDetail } from './transaction-detail'
import { FilterSheet, MainFilters } from './transaction-filters'
import { TransactionList } from './transaction-list'

/** The list and one transaction: two screens on a phone, side by side on a desktop. */
export function TransactionsPage() {
  const { id } = useParams()
  const { search } = useLocation()
  const [filters, setFilters] = useFilters()
  const [isFiltering, setIsFiltering] = useState(false)

  const monthQuery = useMonthTransactions(filters.month)
  const voidedQuery = useVoidedTransactions(filters.month, filters.voided)
  // What was planned for another month and never confirmed would be lost there.
  const overdueQuery = useOverduePlans(filters.month === toMonth(today()))

  const all = [
    ...(filters.month === toMonth(today()) ? (overdueQuery.data ?? []) : []),
    ...(monthQuery.data ?? []),
    ...(filters.voided ? (voidedQuery.data ?? []) : []),
  ]
  const visible = all.filter((transaction) => matchesFilters(transaction, filters))
  const groups = groupTransactions(visible)
  const shownId = id ?? groups.days[0]?.transactions[0].transactionId ?? groups.planned[0]?.transactionId
  const failed = [monthQuery, voidedQuery, overdueQuery].find((query) => query.isError && !query.data)

  return (
    <>
      <div className={cn(id && 'hidden lg:block')}>
        <Header filters={filters} onChange={setFilters} onFilter={() => setIsFiltering(true)} />
      </div>

      <div className="contenedor lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)_minmax(20rem,24rem)] lg:gap-12 lg:pt-6.5">
        <section aria-label="Filtros" className="hidden content-start gap-5.5 lg:grid">
          <MainFilters filters={filters} onChange={setFilters} />
          <button
            type="button"
            onClick={() => setIsFiltering(true)}
            className="justify-self-start py-1 font-semibold underline underline-offset-4"
          >
            Más filtros
          </button>
        </section>

        <section aria-label="Movimientos" className={cn('min-w-0 pt-3 lg:pt-1', id && 'hidden lg:block')}>
          {failed && <QueryError title="No pudimos cargar tus movimientos" query={failed} />}
          {!failed && monthQuery.isPending && <ListSkeleton />}
          {!failed && monthQuery.data && visible.length > 0 && (
            <TransactionList groups={groups} search={search} selectedId={id} shownId={shownId} />
          )}
          {!failed && monthQuery.data && visible.length === 0 && (
            <EmptyList isFiltered={all.length > 0} onClear={() => setFilters({ ...NO_FILTERS, status: null, search: '' })} />
          )}
        </section>

        <div className={cn('min-w-0 lg:block', !id && 'hidden')}>
          {/* The list's title is hidden on a phone, and this one has only what the transaction says. */}
          {id && <h1 className="sr-only lg:hidden">Movimiento</h1>}
          {shownId && (
            <TransactionDetail
              key={shownId}
              id={shownId}
              known={all.find((transaction) => transaction.transactionId === shownId)}
              search={search}
            />
          )}
        </div>
      </div>

      <FilterSheet
        open={isFiltering}
        onClose={() => setIsFiltering(false)}
        filters={filters}
        onChange={setFilters}
        count={visible.length}
      />
    </>
  )
}

function EmptyList({ isFiltered, onClear }: { isFiltered: boolean; onClear: () => void }) {
  if (isFiltered) {
    return <MessageState title="Nada coincide con lo que buscas" action={<Button onClick={onClear}>Quitar los filtros</Button>} />
  }
  return (
    <MessageState
      title="Sin movimientos este mes"
      action={
        <Link to={REGISTER_PATH} className={buttonVariants({ variant: 'principal' })}>
          Registrar un movimiento
        </Link>
      }
    />
  )
}

interface HeaderProps {
  filters: Filters
  onChange: (changes: Partial<Filters>) => void
  onFilter: () => void
}

function Header({ filters, onChange, onFilter }: HeaderProps) {
  const [isChoosingMonth, setIsChoosingMonth] = useState(false)
  const [isSearching, setIsSearching] = useState(filters.search !== '')
  const count = countFilters(filters)

  return (
    <>
      <PageHeader
        title={
          <button
            type="button"
            onClick={() => setIsChoosingMonth(true)}
            className="flex max-w-full items-center gap-1.5 text-[clamp(1.375rem,7.5vw,1.875rem)] tracking-tight lg:text-[2.75rem]"
          >
            <span className="sr-only">Movimientos de</span>{' '}
            {formatMonth(filters.month)}
            <ChevronDown aria-hidden="true" size={24} strokeWidth={2.4} className="shrink-0 lg:size-8" />
          </button>
        }
        tabs={<StatusFilter value={filters.status} onChange={(status) => onChange({ status })} />}
        action={
          <>
            <div className="-mr-2.5 flex lg:hidden">
              <IconButton
                icon={isSearching ? X : Search}
                label={isSearching ? 'Cerrar la búsqueda' : 'Buscar'}
                onClick={() => {
                  if (isSearching) onChange({ search: '' })
                  setIsSearching(!isSearching)
                }}
              />
              <span className="relative">
                <IconButton
                  icon={SlidersHorizontal}
                  label={count > 0 ? `Filtrar (${count})` : 'Filtrar'}
                  onClick={onFilter}
                />
                {count > 0 && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 right-0 grid size-5 place-items-center rounded-full bg-tinta text-[0.8125rem] font-bold text-papel"
                  >
                    {count}
                  </span>
                )}
              </span>
            </div>
            <div className="hidden lg:block">
              <SearchField value={filters.search} onChange={(search) => onChange({ search })} />
            </div>
          </>
        }
      >
        {isSearching && (
          <div className="mt-2 mb-1 lg:hidden">
            <SearchField autoFocus value={filters.search} onChange={(search) => onChange({ search })} />
          </div>
        )}
      </PageHeader>
      <MonthSheet
        open={isChoosingMonth}
        onClose={() => setIsChoosingMonth(false)}
        value={filters.month}
        onChange={(month) => {
          onChange({ month })
          setIsChoosingMonth(false)
        }}
      />
    </>
  )
}

interface SearchFieldProps {
  value: string
  onChange: (search: string) => void
  autoFocus?: boolean
}

/** It keeps its own text: the address changes a moment later, and typing fast would lose letters. */
function SearchField({ value, onChange, autoFocus }: SearchFieldProps) {
  const [text, setText] = useState(value)
  const [lastValue, setLastValue] = useState(value)
  if (value !== lastValue) {
    setLastValue(value)
    if (value === '') setText('')
  }

  return (
    <div className="relative">
      <Search aria-hidden="true" size={21} strokeWidth={2.3} className="absolute top-3.25 left-4" />
      <input
        type="search"
        aria-label="Buscar en este mes"
        placeholder="Buscar en este mes"
        autoFocus={autoFocus}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          onChange(event.target.value)
        }}
        className="h-12 w-full rounded-full border-2 border-tinta bg-papel pr-4 pl-11.5 lg:w-62"
      />
    </div>
  )
}
