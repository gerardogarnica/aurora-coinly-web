import { Plus } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { IconLink } from '@/components/ui/icon-button'
import { PillGroup } from '@/components/ui/pill-group'
import { useCategories } from '@/features/categories/hooks/use-categories'
import { useWallets } from '@/features/wallets/hooks/use-wallets'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { MessageState } from '@/shared/components/message-state'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'
import { formatMonth } from '@/shared/lib/dates'
import { currencySymbol, formatMoney } from '@/shared/lib/money'
import { describeTotals, sumByCurrency } from '@/shared/lib/sum-by-currency'
import { useOriginState } from '@/shared/lib/use-origin'
import { budgetsPath, newBudgetPath, newGoalPath, PLAN_PARAM, planPath, type BudgetView } from '../constants/paths'
import { useAnnualGoals, useBudgets } from '../hooks/use-plan'
import { usePlanMonth } from '../hooks/use-plan-month'
import { contributionIn, toBudgetGroups, toGoalGroups } from '../lib/budget-items'
import { BudgetList } from './budget-list'
import { OccasionalWallets } from './occasional-wallets'

const VIEWS: { value: BudgetView; label: string }[] = [
  { value: 'fijos', label: 'Fijos' },
  { value: 'variables', label: 'Variables' },
  { value: 'metas', label: 'Metas' },
]

/** The monthly budgets of a kind, or the annual goals. */
export function BudgetsPage() {
  const month = usePlanMonth()
  const navigate = useNavigate()
  const origin = useOriginState()
  const [searchParams] = useSearchParams()
  const view = VIEWS.find(({ value }) => value === searchParams.get(PLAN_PARAM.view))?.value ?? 'fijos'
  const isGoals = view === 'metas'

  return (
    <>
      <PageHeader
        title="Presupuestos"
        back={{ to: planPath(month), label: 'Volver al plan' }}
        tabs={
          <PillGroup
            label="Ver"
            outline="ink"
            className="w-full lg:max-w-md"
            options={VIEWS}
            value={view}
            onChange={(value) => navigate(budgetsPath(month, value), { replace: true })}
          />
        }
        action={
          <IconLink
            to={isGoals ? newGoalPath(month) : newBudgetPath(month)}
            state={origin}
            icon={Plus}
            label={isGoals ? 'Agregar meta' : 'Agregar presupuesto'}
            className="-mr-2.5"
          />
        }
      />
      <div className="contenedor">
        <div className="mx-auto max-w-xl pt-3 lg:pt-6">
          {isGoals ? <Goals month={month} /> : <MonthBudgets key={view} month={month} view={view} />}
        </div>
      </div>
    </>
  )
}

function MonthBudgets({ month, view }: { month: string; view: 'fijos' | 'variables' }) {
  const origin = useOriginState()
  const query = useBudgets(month)

  if (query.isError && !query.data) return <QueryError title="No pudimos cargar tus presupuestos" query={query} />
  if (!query.data) return <ListSkeleton />

  const groups = toBudgetGroups(query.data, view === 'fijos' ? 'Fixed' : 'Variable', month)
  const items = groups.flatMap((group) => group.items)
  if (items.length === 0) {
    return (
      <MessageState
        title={view === 'fijos' ? 'Aún no presupuestas gastos fijos' : 'Aún no presupuestas gastos variables'}
        description={
          view === 'fijos'
            ? 'Son los que llegan cada mes por casi lo mismo, como el arriendo o el internet.'
            : 'Son los que llegan cada mes con un monto distinto, como el supermercado.'
        }
        action={
          <Link to={newBudgetPath(month)} state={origin} className={buttonVariants({ variant: 'principal' })}>
            Agregar presupuesto
          </Link>
        }
      />
    )
  }
  return (
    <>
      <p className="mb-1.5 flex justify-between gap-3 text-base">
        <span className="text-tinta-suave">{formatMonth(month)}</span>
        <span>
          <strong>{describeTotals(sumByCurrency(items.map(({ currency, spent }) => ({ currency, amount: spent }))))}</strong>{' '}
          de {describeTotals(sumByCurrency(items))}
        </span>
      </p>
      <BudgetList label={view === 'fijos' ? 'Fijos' : 'Variables'} groups={groups} />
    </>
  )
}

function Goals({ month }: { month: string }) {
  const origin = useOriginState()
  const year = month.slice(0, 4)
  const goalsQuery = useAnnualGoals(year)
  const categoriesQuery = useCategories()
  const walletsQuery = useWallets()
  const failed = [goalsQuery, categoriesQuery, walletsQuery].find((query) => query.isError && !query.data)

  if (failed) return <QueryError title="No pudimos cargar tus metas" query={failed} />
  if (!goalsQuery.data || !categoriesQuery.data || !walletsQuery.data) return <ListSkeleton />

  const goals = goalsQuery.data
  if (goals.length === 0) {
    return (
      <MessageState
        title={`Aún no tienes metas para ${year}`}
        description="Una meta reparte en el año un gasto que llega de vez en cuando, como la matrícula o un viaje."
        action={
          <Link to={newGoalPath(month)} state={origin} className={buttonVariants({ variant: 'principal' })}>
            Agregar meta
          </Link>
        }
      />
    )
  }

  const [main, ...others] = sumByCurrency(
    goals.map((goal) => ({ currency: goal.currency, amount: contributionIn(goal, month) })),
  )
  return (
    <>
      <h2 className="font-semibold">Aparta en {formatMonth(month).toLowerCase()}</h2>
      <p className="text-[3.125rem] leading-none font-extrabold tracking-[-0.03em]">
        {currencySymbol(main.currency)}
        {formatMoney(main.amount)}
      </p>
      {others.length > 0 && <p className="mt-1 font-semibold">y {describeTotals(others)}</p>}
      <p className="mt-2 text-base text-tinta-suave">
        Así los gastos que no llegan cada mes te encuentran con el dinero listo.
      </p>
      <h2 className="mt-4 border-t-2 border-patina-clara pt-3.5 text-[1.1875rem] font-bold">{year}</h2>
      <BudgetList label={`Metas de ${year}`} groups={toGoalGroups(goals, categoriesQuery.data, month)} />
      <div className="mt-2 border-t-2 border-patina-clara pt-3">
        <OccasionalWallets wallets={walletsQuery.data} />
      </div>
      <p className="mt-2 text-nota text-tinta-suave">
        En {Number(year) + 1} cada meta empieza de cero, repartida en doce meses.
      </p>
    </>
  )
}
