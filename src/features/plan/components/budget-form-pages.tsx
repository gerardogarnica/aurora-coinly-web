import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CATEGORIES_PATH } from '@/app/layout/nav-items'
import { buttonVariants } from '@/components/ui/button-variants'
import { BudgetTypeField } from '@/features/categories/components/budget-type-field'
import { useCategories } from '@/features/categories/hooks/use-categories'
import type { Category, Subcategory } from '@/features/categories/services/categories.service'
import { updateSubcategory } from '@/features/categories/services/categories.service'
import { ConfirmSheet } from '@/shared/components/confirm-sheet'
import { MessageState } from '@/shared/components/message-state'
import { formatMonth, today, toMonth } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { useOrigin } from '@/shared/lib/use-origin'
import { budgetsPath, newBudgetPath, newGoalPath, PLAN_PARAM } from '../constants/paths'
import { useCurrencies } from '../hooks/use-currencies'
import { useBudget, useBudgets, usePlanMutation } from '../hooks/use-plan'
import { usePlanMonth } from '../hooks/use-plan-month'
import { saveSchedule } from '../lib/save-schedule'
import { amountIn, hasEnded, nameMonth } from '../lib/schedule'
import { createBudget, type Budget, type BudgetType, type NewSchedule } from '../services/plan.service'
import { AvailableChange } from './available-change'
import { CurrencyField } from './currency-field'
import { FormGate } from '@/shared/components/form-gate'
import { MonthlyAmountForm } from './monthly-amount-form'
import { Purchases } from './purchases'
import { RemoveButton } from './remove-button'
import { SpendingBar } from './spending-bar'
import { SubcategoryStep } from './subcategory-step'

const viewOf = (type: BudgetType | null) => (type === 'Variable' ? 'variables' : 'fijos')

/** First which expense, then how much. */
export function NewBudgetPage() {
  // A past month can't be planned any more.
  const viewed = usePlanMonth()
  const month = viewed < toMonth(today()) ? toMonth(today()) : viewed
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const closeTo = useOrigin(budgetsPath(month, 'fijos'))
  const categoriesQuery = useCategories()
  const budgetsQuery = useBudgets(month)
  const failed = [categoriesQuery, budgetsQuery].find((query) => query.isError && !query.data)

  if (failed || !categoriesQuery.data || !budgetsQuery.data) {
    return <FormGate title="Agregar presupuesto" closeTo={closeTo} failed={failed} />
  }

  const { categories: budgeted, unbudgeted } = budgetsQuery.data
  const taken = new Set(budgeted.flatMap((item) => item.budgets.map((budget) => budget.subcategoryId)))
  const chosenId = searchParams.get(PLAN_PARAM.subcategory)
  const category = categoriesQuery.data.find((item) =>
    item.subcategories.some((subcategory) => subcategory.subcategoryId === chosenId),
  )
  const subcategory = category?.subcategories.find((item) => item.subcategoryId === chosenId)

  if (category && subcategory && subcategory.budgetType !== 'Occasional') {
    return (
      <NewBudgetForm
        category={category}
        subcategory={subcategory}
        month={month}
        spentIn={unbudgeted.find((item) => item.subcategoryId === chosenId)?.currency}
        closeTo={closeTo}
      />
    )
  }
  return (
    <SubcategoryStep
      title="¿Qué gasto presupuestas?"
      closeTo={closeTo}
      categories={categoriesQuery.data}
      accepts={(item) => item.budgetType !== 'Occasional' && !taken.has(item.subcategoryId)}
      describe={(item) => {
        const spending = unbudgeted.filter((spent) => spent.subcategoryId === item.subcategoryId)
        const spent = spending.map((entry) => `${formatMoney(entry.amount)}${entry.currency === 'USD' ? '' : ` ${entry.currency}`}`)
        return spent.length > 0 ? `gastaste ${spent.join(' y ')} en ${nameMonth(month).toLowerCase()}` : ''
      }}
      onChoose={(id) =>
        navigate(newBudgetPath(month, id), { replace: true, state: { from: closeTo } })
      }
      empty={
        <MessageState
          title="No te queda ningún gasto por presupuestar"
          description="Aquí aparecen tus gastos fijos y variables que aún no tienen presupuesto."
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

interface NewBudgetFormProps {
  category: Category
  subcategory: Subcategory
  month: string
  /** The currency of what was already spent without a budget. */
  spentIn?: string
  closeTo: string
}

function NewBudgetForm({ category, subcategory, month, spentIn, closeTo }: NewBudgetFormProps) {
  const navigate = useNavigate()
  const currencies = useCurrencies()
  const [chosenCurrency, setCurrency] = useState<string | null>(null)
  const currency = chosenCurrency ?? spentIn ?? currencies[0]
  const { mutate, isPending, error } = usePlanMutation(
    (schedule: NewSchedule) => createBudget(subcategory.subcategoryId, currency, schedule),
    () => navigate(closeTo, { replace: true }),
  )

  return (
    <MonthlyAmountForm
      title={subcategory.name}
      closeTo={closeTo}
      question="¿Cuánto al mes?"
      currency={currency}
      viewed={month}
      submitLabel="Agregar presupuesto"
      onSubmit={mutate}
      isPending={isPending}
      error={error}
      summary={(amount, from) => <AvailableChange month={from} currency={currency} planned={amount} />}
    >
      <CurrencyField currencies={currencies} value={currency} onChange={setCurrency} />
      <p className="text-base text-tinta-suave">
        Es un gasto {subcategory.budgetType === 'Fixed' ? 'fijo' : 'variable'} de {category.name}. Cuenta todo lo que gastes
        en el mes, también lo que ya registraste.
      </p>
    </MonthlyAmountForm>
  )
}

export function EditBudgetPage() {
  const { id = '' } = useParams()
  const month = usePlanMonth()
  const query = useBudget(id, month)
  const closeTo = useOrigin(budgetsPath(month, viewOf(query.data?.budgetType ?? null)))

  if (!query.data) return <FormGate title="Presupuesto" closeTo={closeTo} failed={query.isError ? query : undefined} />
  if (hasEnded(query.data)) {
    return (
      <FormGate title={query.data.category.subcategoryName} closeTo={closeTo}>
        <div className="contenedor">
          <div className="mx-auto max-w-xl pt-5">
            <BudgetSpending budget={query.data} month={month} />
            <p className="mt-4 text-tinta-suave">
              Este presupuesto terminó en {formatMonth(toMonth(query.data.lastMonth ?? month)).toLowerCase()}, así que ya no
              se puede cambiar.
            </p>
          </div>
        </div>
      </FormGate>
    )
  }
  return <EditBudgetForm budget={query.data} month={month} closeTo={closeTo} />
}

function BudgetSpending({ budget, month }: { budget: Budget; month: string }) {
  const { spent, amount, remaining, currency, category, purchases } = budget
  return (
    <div>
      <SpendingBar
        title={`Gastado en ${formatMonth(month).toLowerCase()}`}
        color={category.color}
        {...{ spent, amount, remaining, currency }}
      />
      <Purchases purchases={purchases} />
    </div>
  )
}

function EditBudgetForm({ budget, month, closeTo }: { budget: Budget; month: string; closeTo: string }) {
  const navigate = useNavigate()
  const { budgetId, category, currency, budgetType } = budget
  const { categoryId, subcategoryId, subcategoryName: name } = category
  const [chosenType, setType] = useState<BudgetType | null>(null)
  const type = chosenType ?? budgetType
  const [isLeaving, setIsLeaving] = useState(false)

  const save = usePlanMutation(
    async (schedule: NewSchedule) => {
      if (type !== budgetType) await updateSubcategory(categoryId, subcategoryId, { name, budgetType: type })
      await saveSchedule('budgets', budgetId, budget, schedule)
    },
    () => navigate(closeTo, { replace: true }),
  )
  // An occasional expense has an annual goal instead, so this budget ends.
  const toOccasional = usePlanMutation(
    () => updateSubcategory(categoryId, subcategoryId, { name, budgetType: 'Occasional' }),
    () => navigate(newGoalPath(month, subcategoryId), { replace: true, state: { from: closeTo } }),
  )

  return (
    <>
      <MonthlyAmountForm
        title={name}
        closeTo={closeTo}
        question="¿Cuánto al mes?"
        currency={currency}
        schedule={budget}
        viewed={month}
        submitLabel="Guardar cambio"
        onSubmit={save.mutate}
        isPending={save.isPending}
        error={save.error}
        after={
          <>
            <div>
              <h2 aria-hidden="true" className="mb-2 font-bold">
                Tipo de gasto
              </h2>
              <BudgetTypeField
                value={type}
                onChange={(value) => (value === 'Occasional' ? setIsLeaving(true) : setType(value))}
              />
            </div>
            <RemoveButton
              kind="budgets"
              id={budgetId}
              schedule={budget}
              noun="presupuesto"
              name={name}
              doneTo={closeTo}
            />
          </>
        }
        summary={(amount, from) => (
          <AvailableChange month={from} currency={currency} planned={amount - amountIn(budget, from)} />
        )}
      >
        <BudgetSpending budget={budget} month={month} />
      </MonthlyAmountForm>
      <ConfirmSheet
        title={`¿Cambiar ${name} a ocasional?`}
        description={`Su presupuesto mensual deja de contar desde ${nameMonth(toMonth(today())).toLowerCase()} y puedes ponerle una meta para todo el año. Los meses anteriores no cambian.`}
        confirmLabel="Cambiar a ocasional"
        open={isLeaving}
        onClose={() => {
          setIsLeaving(false)
          toOccasional.reset()
        }}
        onConfirm={() => toOccasional.mutate()}
        isPending={toOccasional.isPending}
        error={toOccasional.error}
      />
    </>
  )
}
