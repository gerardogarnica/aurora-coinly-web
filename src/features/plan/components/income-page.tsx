import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { today, toMonth } from '@/shared/lib/dates'
import { useOrigin } from '@/shared/lib/use-origin'
import { PLAN_PARAM, planPath } from '../constants/paths'
import { useCurrencies } from '../hooks/use-currencies'
import { useExpectedIncomes, usePlanMutation } from '../hooks/use-plan'
import { usePlanMonth } from '../hooks/use-plan-month'
import { saveSchedule } from '../lib/save-schedule'
import { amountIn } from '../lib/schedule'
import { createExpectedIncome, type ExpectedIncome, type NewSchedule } from '../services/plan.service'
import { AvailableChange } from './available-change'
import { CurrencyField } from './currency-field'
import { FormGate } from '@/shared/components/form-gate'
import { MonthlyAmountForm } from './monthly-amount-form'
import { RemoveButton } from './remove-button'

const TITLE = 'Ingreso esperado'

/** How much comes in each month, one amount per currency. */
export function IncomePage() {
  const viewed = usePlanMonth()
  const month = viewed < toMonth(today()) ? toMonth(today()) : viewed
  const closeTo = useOrigin(planPath(viewed))
  const [searchParams] = useSearchParams()
  const owned = useCurrencies()
  const [chosen, setChosen] = useState(searchParams.get(PLAN_PARAM.currency))
  const query = useExpectedIncomes(month)

  if (!query.data) return <FormGate title={TITLE} closeTo={closeTo} failed={query.isError ? query : undefined} />

  // One may be expected in a currency without any account yet.
  const currencies = [...new Set([...owned, ...query.data.map((income) => income.currency)])]
  const currency = chosen && currencies.includes(chosen) ? chosen : currencies[0]
  return (
    <IncomeForm
      key={currency}
      income={query.data.find((item) => item.currency === currency)}
      {...{ month, closeTo, currency, currencies }}
      onCurrency={setChosen}
    />
  )
}

interface IncomeFormProps {
  /** Without one in that currency, it creates it. */
  income?: ExpectedIncome
  month: string
  closeTo: string
  currency: string
  currencies: string[]
  onCurrency: (currency: string) => void
}

function IncomeForm({ income, month, closeTo, currency, currencies, onCurrency }: IncomeFormProps) {
  const navigate = useNavigate()
  const { mutate, isPending, error } = usePlanMutation(
    async (schedule: NewSchedule) => {
      if (income) await saveSchedule('expectedincomes', income.expectedIncomeId, income, schedule)
      else await createExpectedIncome(currency, schedule)
    },
    () => navigate(closeTo, { replace: true }),
  )

  return (
    <MonthlyAmountForm
      title={TITLE}
      closeTo={closeTo}
      question="¿Cuánto esperas al mes?"
      currency={currency}
      schedule={income}
      viewed={month}
      submitLabel={income ? 'Guardar cambio' : 'Guardar'}
      onSubmit={mutate}
      isPending={isPending}
      error={error}
      after={
        income && (
          <RemoveButton
            kind="expectedincomes"
            id={income.expectedIncomeId}
            schedule={income}
            noun="ingreso esperado"
            doneTo={closeTo}
          />
        )
      }
      summary={(amount, from) => (
        <AvailableChange month={from} currency={currency} income={amount - (income ? amountIn(income, from) : 0)} />
      )}
    >
      <CurrencyField currencies={currencies} value={currency} onChange={onCurrency} />
      <p className="text-base text-tinta-suave">
        Suma todo lo que recibes en un mes normal. Solo sirve para armar tu plan: no registra ningún ingreso.
      </p>
    </MonthlyAmountForm>
  )
}
