import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CATEGORIES_PATH } from '@/app/layout/nav-items'
import { buttonVariants } from '@/components/ui/button-variants'
import { useCategories } from '@/features/categories/hooks/use-categories'
import type { Subcategory } from '@/features/categories/services/categories.service'
import { useYearTransactions } from '@/features/transactions/hooks/use-transactions'
import { MessageState } from '@/shared/components/message-state'
import { formatMonth, today, toMonth } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { sumByCurrency } from '@/shared/lib/sum-by-currency'
import { useOrigin } from '@/shared/lib/use-origin'
import { budgetsPath, newGoalPath, PLAN_PARAM } from '../constants/paths'
import { useCurrencies } from '../hooks/use-currencies'
import { useAnnualGoal, useAnnualGoals, usePlanMutation } from '../hooks/use-plan'
import { usePlanMonth } from '../hooks/use-plan-month'
import { contributionIn } from '../lib/budget-items'
import { missingFrom, monthlyShare } from '../lib/goal-share'
import { amountIn, hasEnded, nameMonth } from '../lib/schedule'
import { changeAmount, createAnnualGoal, type AnnualGoal, type NewSchedule } from '../services/plan.service'
import { AvailableChange } from './available-change'
import { CurrencyField } from './currency-field'
import { FormGate } from '@/shared/components/form-gate'
import { MonthlyAmountForm } from './monthly-amount-form'
import { Purchases } from './purchases'
import { RemoveButton } from './remove-button'
import { SpendingBar } from './spending-bar'
import { SubcategoryStep } from './subcategory-step'

export function NewGoalPage() {
  const viewed = usePlanMonth()
  const month = viewed < toMonth(today()) ? toMonth(today()) : viewed
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const closeTo = useOrigin(budgetsPath(month, 'metas'))
  const categoriesQuery = useCategories()
  const goalsQuery = useAnnualGoals(month.slice(0, 4))
  const failed = [categoriesQuery, goalsQuery].find((query) => query.isError && !query.data)

  if (failed || !categoriesQuery.data || !goalsQuery.data) {
    return <FormGate title="Agregar meta" closeTo={closeTo} failed={failed} />
  }

  const taken = new Set(goalsQuery.data.filter((goal) => !hasEnded(goal)).map((goal) => goal.subcategoryId))
  const chosen = categoriesQuery.data
    .flatMap((category) => category.subcategories)
    .find((item) => item.subcategoryId === searchParams.get(PLAN_PARAM.subcategory) && item.budgetType === 'Occasional')

  if (chosen) return <NewGoalForm subcategory={chosen} month={month} closeTo={closeTo} />
  return (
    <SubcategoryStep
      title="¿Para qué gasto?"
      closeTo={closeTo}
      categories={categoriesQuery.data}
      accepts={(item) => item.budgetType === 'Occasional' && !taken.has(item.subcategoryId)}
      onChoose={(id) => navigate(newGoalPath(month, id), { replace: true, state: { from: closeTo } })}
      empty={
        <MessageState
          title="No te queda ningún gasto ocasional"
          description="Aquí aparecen tus gastos ocasionales que aún no tienen una meta. El tipo de cada gasto se cambia en su categoría."
          action={
            <Link to={CATEGORIES_PATH} className={buttonVariants()}>
              Ver tus categorías
            </Link>
          }
        />
      }
    />
  )
}

interface NewGoalFormProps {
  subcategory: Subcategory
  month: string
  closeTo: string
}

function NewGoalForm({ subcategory, month, closeTo }: NewGoalFormProps) {
  const navigate = useNavigate()
  const currencies = useCurrencies()
  const [currency, setCurrency] = useState(currencies[0])
  const thisYear = today().slice(0, 4)
  const { data: transactions } = useYearTransactions(thisYear)
  const { mutate, isPending, error } = usePlanMutation(
    ({ amount, month: start }: NewSchedule) => createAnnualGoal(subcategory.subcategoryId, currency, amount, start),
    () => navigate(closeTo, { replace: true }),
  )

  const spent =
    sumByCurrency(
      (transactions ?? []).filter(
        ({ category, status }) =>
          category.subcategoryId === subcategory.subcategoryId && (status === 'Paid' || status === 'Pending'),
      ),
    ).find((total) => total.currency === currency)?.amount ?? 0

  return (
    <MonthlyAmountForm
      title={subcategory.name}
      closeTo={closeTo}
      question="¿Cuánto al año?"
      currency={currency}
      viewed={month}
      hasLastMonth={false}
      submitLabel="Agregar meta"
      onSubmit={mutate}
      isPending={isPending}
      error={error}
      summary={(amount, from) => {
        // Only what was spent in the year it starts no longer has to be set aside.
        const alreadySpent = from.startsWith(thisYear) ? spent : 0
        const share = monthlyShare(amount - alreadySpent, from)
        // Without the spending of the year the figure could be wrong, so there is none.
        if (!transactions) return null
        return (
          <>
            <Share share={share} month={from} spent={alreadySpent} />
            <AvailableChange month={from} currency={currency} planned={share} />
          </>
        )
      }}
    >
      <CurrencyField currencies={currencies} value={currency} onChange={setCurrency} />
      <p className="text-base text-tinta-suave">
        Coinly lo reparte entre los meses que quedan del año. Cada enero empieza de nuevo, repartido en doce.
      </p>
    </MonthlyAmountForm>
  )
}

/** What the goal asks for. In December there is no "each month": it is all that is missing. */
function Share({ share, month, spent = 0 }: { share: number; month: string; spent?: number }) {
  const isLast = month.endsWith('-12')
  return (
    <p className="mb-1.5 text-base">
      <strong>
        {isLast ? `Aparta ${formatMoney(share)} en ${nameMonth(month).toLowerCase()}` : `Aparta ${formatMoney(share)} al mes`}
      </strong>
      {!isLast && ` desde ${nameMonth(month).toLowerCase()}`}.
      {spent > 0 && ` Ya descuenta los ${formatMoney(spent)} que gastaste este año.`}
      {isLast && ' Desde enero se reparte en doce meses.'}
    </p>
  )
}

export function EditGoalPage() {
  const { id = '' } = useParams()
  const month = usePlanMonth()
  const year = month.slice(0, 4)
  const query = useAnnualGoal(id, year)
  const closeTo = useOrigin(budgetsPath(month, 'metas'))

  if (!query.data) return <FormGate title="Meta" closeTo={closeTo} failed={query.isError ? query : undefined} />
  if (hasEnded(query.data)) {
    return (
      <FormGate title={query.data.category.subcategoryName} closeTo={closeTo}>
        <div className="contenedor">
          <div className="mx-auto max-w-xl pt-5">
            <GoalSpending goal={query.data} month={month} />
            <p className="mt-4 text-tinta-suave">
              Esta meta terminó en {formatMonth(toMonth(query.data.lastMonth ?? month)).toLowerCase()}, así que ya no se puede
              cambiar.
            </p>
          </div>
        </div>
      </FormGate>
    )
  }
  return <EditGoalForm goal={query.data} month={month} closeTo={closeTo} />
}

function GoalSpending({ goal, month }: { goal: AnnualGoal; month: string }) {
  const { year, spent, goal: amount, remaining, currency, category, purchases } = goal
  const contribution = contributionIn(goal, month)
  return (
    <div>
      <SpendingBar
        title={`Gastado en ${year}`}
        color={category.color}
        detail={contribution > 0 ? `. Aparta ${formatMoney(contribution)} en ${formatMonth(month).toLowerCase()}` : ''}
        {...{ spent, amount, remaining, currency }}
      />
      <Purchases purchases={purchases} />
    </div>
  )
}

function EditGoalForm({ goal, month, closeTo }: { goal: AnnualGoal; month: string; closeTo: string }) {
  const navigate = useNavigate()
  const { annualGoalId, category, currency } = goal
  const { mutate, isPending, error } = usePlanMutation(
    async ({ amount, month: from }: NewSchedule) => {
      if (amount !== amountIn(goal, from)) await changeAmount('annualgoals', annualGoalId, amount, from)
    },
    () => navigate(closeTo, { replace: true }),
  )

  return (
    <MonthlyAmountForm
      title={category.subcategoryName}
      closeTo={closeTo}
      question="¿Cuánto al año?"
      currency={currency}
      schedule={goal}
      viewed={month}
      hasLastMonth={false}
      submitLabel="Guardar cambio"
      onSubmit={mutate}
      isPending={isPending}
      error={error}
      after={
        <RemoveButton
          kind="annualgoals"
          id={annualGoalId}
          schedule={goal}
          noun="meta"
          name={category.subcategoryName}
          doneTo={closeTo}
        />
      }
      summary={(amount, from) =>
        amount !== amountIn(goal, from) && <GoalChange goalId={annualGoalId} amount={amount} month={from} currency={currency} />
      }
    >
      <GoalSpending goal={goal} month={month} />
    </MonthlyAmountForm>
  )
}

interface GoalChangeProps {
  goalId: string
  amount: number
  month: string
  currency: string
}

/** The change can start in another year than the one on screen, and each year has its own contributions. */
function GoalChange({ goalId, amount, month, currency }: GoalChangeProps) {
  const { data: goal } = useAnnualGoal(goalId, month.slice(0, 4))
  if (!goal) return null

  const share = monthlyShare(missingFrom(goal, amount, month), month)
  return (
    <>
      <Share share={share} month={month} />
      <AvailableChange month={month} currency={currency} planned={share - contributionIn(goal, month)} />
    </>
  )
}
