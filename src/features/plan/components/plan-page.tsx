import { useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight, Pencil, Plus } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { IconLink } from '@/components/ui/icon-button'
import { PillGroup } from '@/components/ui/pill-group'
import { useCategories } from '@/features/categories/hooks/use-categories'
import { useWallets } from '@/features/wallets/hooks/use-wallets'
import { cn } from '@/lib/utils'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { MessageState } from '@/shared/components/message-state'
import { Money } from '@/shared/components/money'
import { MonthSheet } from '@/shared/components/month-sheet'
import { QueryError } from '@/shared/components/query-error'
import { formatMonth, today, toMonth } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { useOriginState } from '@/shared/lib/use-origin'
import {
  budgetsPath,
  incomePath,
  newBudgetPath,
  newContributionPath,
  newGoalPath,
  PLAN_PARAM,
  planPath,
  savingsPath,
} from '../constants/paths'
import { useAnnualGoals, useBudgets, useContributions, useMonthlyPlan } from '../hooks/use-plan'
import { usePlanMonth } from '../hooks/use-plan-month'
import { toBudgetGroups, toGoalGroups } from '../lib/budget-items'
import { emptyPlan, getParts, getPlanned, type PartId, type PlanPart } from '../lib/parts'
import { getReview, getUnbudgeted, type ReviewSources } from '../lib/review'
import { monthLimits } from '../lib/schedule'
import type { AnnualGoalSummary, CurrencyPlan } from '../services/plan.service'
import { BudgetList } from './budget-list'
import { PlanRoll } from './plan-roll'
import { ReviewList } from './review-list'
import { SavingsList } from './savings-list'

/** What the income of a month is for, how it is going and what needs a decision. */
export function PlanPage() {
  const month = usePlanMonth()
  const [searchParams] = useSearchParams()
  const planQuery = useMonthlyPlan(month)
  const budgetsQuery = useBudgets(month)
  const contributionsQuery = useContributions(month)
  const goalsQuery = useAnnualGoals(month.slice(0, 4))
  const categoriesQuery = useCategories()
  const walletsQuery = useWallets()

  const queries = [planQuery, budgetsQuery, contributionsQuery, goalsQuery, categoriesQuery, walletsQuery]
  const failed = queries.find((query) => query.isError && !query.data)
  const plans = planQuery.data ?? []
  const plan =
    plans.find((item) => item.currency === searchParams.get(PLAN_PARAM.currency)) ??
    plans.find((item) => item.currency === 'USD') ??
    plans[0] ??
    emptyPlan('USD')
  const isEmpty = plans.every((item) => item.income.planned === null && getPlanned(item) === 0)

  const isReady =
    planQuery.data &&
    budgetsQuery.data &&
    contributionsQuery.data &&
    goalsQuery.data &&
    categoriesQuery.data &&
    walletsQuery.data
  const content = isReady && {
    month,
    plan,
    budgets: budgetsQuery.data,
    contributions: contributionsQuery.data,
    categories: categoriesQuery.data,
    wallets: walletsQuery.data,
  }

  return (
    <>
      <PlanHeader month={month} plan={plan} currencies={plans.map((item) => item.currency).sort().reverse()} hasFigures={!!content && !isEmpty} />
      {failed && <QueryError title="No pudimos cargar tu plan" query={failed} />}
      {!failed && !isReady && (
        <div className="contenedor pt-5">
          <ListSkeleton />
        </div>
      )}
      {content && isEmpty && <EmptyPlan month={month} />}
      {content && !isEmpty && (
        <div className="contenedor">
          <div className="relative -mt-5.5 lg:-mt-5">
            <PlanRoll parts={getParts(plan)} available={plan.available} />
          </div>
          <div className="lg:hidden">
            <Parts plan={plan} month={month} />
            <Review {...content} />
          </div>
          <Columns {...content} goals={goalsQuery.data ?? []} />
        </div>
      )}
    </>
  )
}

interface PlanHeaderProps {
  month: string
  plan: CurrencyPlan
  /** The ones with something this month, dollars first. */
  currencies: string[]
  hasFigures: boolean
}

function PlanHeader({ month, plan, currencies, hasFigures }: PlanHeaderProps) {
  const navigate = useNavigate()
  const origin = useOriginState()
  const [isChoosingMonth, setIsChoosingMonth] = useState(false)
  const { currency, available, income } = plan
  // Dollars are the ones that go without saying, so only another currency stays in the address.
  const inAddress = currency === 'USD' ? undefined : currency
  const figure = available ?? getPlanned(plan)
  const figureLabel = available === null ? 'Suma de tu plan' : available < 0 ? 'Faltan en tu plan' : 'Libre en tu plan'

  return (
    <header className="bg-patina">
      <div className={cn('contenedor pt-3 lg:pt-5', hasFigures ? 'pb-11 lg:pb-10' : 'pb-7')}>
        <div className="flex min-h-11 items-center justify-between gap-2">
          <h1 className="min-w-0 text-[1.375rem] font-bold lg:font-semibold">
            <button type="button" onClick={() => setIsChoosingMonth(true)} className="flex items-center gap-2 text-left">
              <span>
                <span className="lg:hidden">Plan</span>
                <span className="hidden lg:inline">{hasFigures ? figureLabel : 'Plan'}</span> de{' '}
                {formatMonth(month).toLowerCase()}
              </span>
              <ChevronDown aria-hidden="true" size={21} strokeWidth={2.4} className="shrink-0" />
            </button>
          </h1>
          {hasFigures && (
            <IconLink
              to={incomePath(month, inAddress)}
              state={origin}
              icon={Pencil}
              label="Cambiar el ingreso esperado"
              className="-mr-2.5 lg:hidden"
            />
          )}
        </div>
        {hasFigures && (
          <div className="lg:flex lg:items-end lg:justify-between lg:gap-10">
            <div>
              <p className="mt-1 font-semibold lg:hidden">{figureLabel}</p>
              <p>
                <Money
                  amount={Math.abs(figure)}
                  symbol
                  currency={currency}
                  className={cn(
                    'block font-extrabold tracking-[-0.03em] lg:text-[5.25rem]',
                    // A longer figure has to be smaller to stay in one line.
                    Math.abs(figure) >= 10_000 ? 'text-[clamp(2.5rem,14vw,3.75rem)]' : 'text-[clamp(3rem,17.5vw,4.25rem)]',
                    'leading-none',
                  )}
                />
              </p>
              <p className="mt-2.5 text-base lg:hidden">
                {income.planned === null ? (
                  <Link to={incomePath(month, inAddress)} state={origin} className="font-semibold underline underline-offset-4">
                    Di cuánto esperas recibir para ver lo que te queda libre
                  </Link>
                ) : (
                  `Esperas ${formatMoney(income.planned)} y han llegado ${formatMoney(income.actual)}.`
                )}
              </p>
            </div>
            <dl className="mb-1 hidden flex-wrap justify-end gap-x-11 gap-y-3 lg:flex">
              <Figure label="Esperas recibir">
                <Link
                  to={incomePath(month, inAddress)}
                  state={origin}
                  className="flex items-center gap-2 underline-offset-4 hover:underline"
                >
                  {income.planned === null ? 'Indicar' : formatMoney(income.planned)}
                  <Pencil aria-hidden="true" size={20} strokeWidth={2.3} />
                </Link>
              </Figure>
              <Figure label="Ha llegado">{formatMoney(income.actual)}</Figure>
              {plan.unbudgetedSpending > 0 && (
                <Figure label="Sin presupuesto">{formatMoney(plan.unbudgetedSpending)}</Figure>
              )}
            </dl>
          </div>
        )}
        {currencies.length > 1 && (
          <PillGroup
            label="Moneda"
            size="sm"
            outline="ink"
            className="mt-3 mb-1 max-w-56"
            options={currencies.map((value) => ({ value, label: value }))}
            value={currency}
            onChange={(value) => navigate(planPath(month, value === 'USD' ? undefined : value), { replace: true })}
          />
        )}
      </div>
      <MonthSheet
        open={isChoosingMonth}
        onClose={() => setIsChoosingMonth(false)}
        value={month}
        {...monthLimits()}
        onChange={(value) => {
          navigate(planPath(value, inAddress), { replace: true })
          setIsChoosingMonth(false)
        }}
      />
    </header>
  )
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="text-[2.125rem] leading-[1.15] font-bold tracking-tight">{children}</dd>
    </div>
  )
}

function EmptyPlan({ month }: { month: string }) {
  const origin = useOriginState()
  // The past can't be planned any more.
  if (month < toMonth(today())) return <MessageState title={`No tenías un plan en ${formatMonth(month).toLowerCase()}`} />
  return (
    <MessageState
      title={`Aún no tienes un plan para ${formatMonth(month).toLowerCase()}`}
      description="Di cuánto esperas recibir y repártelo entre tus gastos y tu ahorro. Se repite cada mes hasta que lo cambies."
      action={
        <div className="flex flex-col items-center gap-3">
          <Link to={incomePath(month)} state={origin} className={buttonVariants({ variant: 'principal', size: 'lg' })}>
            Indicar mi ingreso
          </Link>
          <Link to={newBudgetPath(month)} state={origin} className={buttonVariants()}>
            Agregar un presupuesto
          </Link>
        </div>
      }
    />
  )
}

/** Where each part of the roll is changed. */
const PART_PATH: Record<PartId, (month: string) => string> = {
  fijos: (month) => budgetsPath(month, 'fijos'),
  variables: (month) => budgetsPath(month, 'variables'),
  ocasionales: (month) => budgetsPath(month, 'metas'),
  ahorro: savingsPath,
}

function describePart({ id, actual }: PlanPart, plan: CurrencyPlan): string {
  if (id === 'ahorro') return `Apartado ${formatMoney(actual)}`
  if (id === 'ocasionales') {
    return `Apartado ${formatMoney(actual)}${plan.occasionalSpending > 0 ? `, gastado ${formatMoney(plan.occasionalSpending)}` : ''}`
  }
  return `Van ${formatMoney(actual)}`
}

function Parts({ plan, month }: { plan: CurrencyPlan; month: string }) {
  return (
    <ul aria-label="Partes del plan" className="mt-3">
      {getParts(plan).map((part) => (
        <li key={part.id}>
          <Link
            to={PART_PATH[part.id](month)}
            className="-mx-3 flex min-h-13.75 items-center gap-3 rounded-2xl px-3 transition-colors hover:bg-patina-clara/60"
          >
            <span
              aria-hidden="true"
              style={{ background: part.color }}
              className="h-9.5 w-6.5 shrink-0 rounded-md border-2 border-tinta"
            />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block font-semibold">{part.label}</span>{' '}
              <span className="text-nota text-tinta-suave">{describePart(part, plan)}</span>
            </span>{' '}
            <span className="text-lg font-bold">{formatMoney(part.planned)}</span>
            <ChevronRight aria-hidden="true" size={20} strokeWidth={2.4} className="shrink-0" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Review(sources: ReviewSources) {
  const items = getReview(sources)
  if (items.length === 0) return null
  return (
    <section aria-label="Para revisar" className="mt-2.5 border-t-2 border-patina-clara pt-3.5">
      <h2 className="mb-0.5 text-[1.1875rem] font-bold">Para revisar</h2>
      <ReviewList items={items} />
    </section>
  )
}

interface ColumnsProps extends ReviewSources {
  goals: AnnualGoalSummary[]
}

/** On a desktop the whole plan fits in one screen. */
function Columns({ goals, ...sources }: ColumnsProps) {
  const { month, plan, budgets, contributions, categories } = sources
  const { currency, fixedExpenses, variableExpenses, occasionalContributions, savings } = plan
  const inCurrency = <Item extends { currency: string }>(items: Item[]) =>
    items.filter((item) => item.currency === currency)
  const mine = { ...budgets, categories: budgets.categories.map((item) => ({ ...item, budgets: inCurrency(item.budgets) })) }
  const unbudgeted = getUnbudgeted(sources)
  const myContributions = inCurrency(contributions)
  const outOf = ({ actual, planned }: { actual: number; planned: number }) =>
    planned > 0 || actual > 0 ? `${formatMoney(actual)} de ${formatMoney(planned)}` : ''

  return (
    <div className="hidden grid-cols-3 gap-11 pt-6 lg:grid">
      <Column title="Fijos" detail={outOf(fixedExpenses)} add={{ label: 'Agregar presupuesto', to: newBudgetPath(month) }}>
        <BudgetList label="Fijos" groups={toBudgetGroups(mine, 'Fixed', month)} />
      </Column>
      <Column
        title="Variables"
        detail={outOf(variableExpenses)}
        add={{ label: 'Agregar presupuesto', to: newBudgetPath(month) }}
      >
        <BudgetList label="Variables" groups={toBudgetGroups(mine, 'Variable', month)} />
      </Column>
      <div className="min-w-0">
        <Column
          title="Metas del año"
          detail={occasionalContributions.planned > 0 ? `${formatMoney(occasionalContributions.planned)} al mes` : ''}
          add={{ label: 'Agregar meta', to: newGoalPath(month) }}
        >
          <BudgetList label="Metas del año" groups={toGoalGroups(inCurrency(goals), categories, month)} />
        </Column>
        <Column
          title="Ahorro del mes"
          detail={outOf(savings)}
          add={{ label: 'Agregar aporte', to: newContributionPath(month) }}
          className="mt-4 border-t-2 border-patina-clara pt-4"
        >
          <SavingsList contributions={myContributions} month={month} />
        </Column>
        {unbudgeted.length > 0 && (
          <Column title="Sin presupuesto" className="mt-4 border-t-2 border-patina-clara pt-4">
            <ReviewList items={unbudgeted} />
          </Column>
        )}
      </div>
    </div>
  )
}

interface ColumnProps {
  title: string
  detail?: string
  add?: { label: string; to: string }
  className?: string
  children: ReactNode
}

function Column({ title, detail, add, className, children }: ColumnProps) {
  const origin = useOriginState()
  return (
    <section aria-label={title} className={cn('min-w-0', className)}>
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <h2 className="text-[1.3125rem] font-bold">{title}</h2>
        {detail && <span className="text-[0.9375rem] font-semibold text-tinta-suave">{detail}</span>}
      </div>
      {children}
      {add && (
        <Link
          to={add.to}
          state={origin}
          className="mt-1 flex min-h-11 w-fit items-center gap-2 text-base font-semibold underline-offset-4 hover:underline"
        >
          <Plus aria-hidden="true" size={19} strokeWidth={2.5} />
          {add.label}
        </Link>
      )}
    </section>
  )
}
