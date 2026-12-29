import { useState, type ReactNode } from 'react'
import { CalendarDays } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PillGroup } from '@/components/ui/pill-group'
import { AmountInput } from '@/shared/components/amount-input'
import { FormError } from '@/shared/components/form-error'
import { FormBody, FormFooter } from '@/shared/components/form-layout'
import { MonthSheet } from '@/shared/components/month-sheet'
import { PageHeader } from '@/shared/components/page-header'
import { formatMonth, toMonth } from '@/shared/lib/dates'
import { formatMoney, parseMoney } from '@/shared/lib/money'
import { amountIn, changeAfter, monthLimits, nameMonth, startChoices } from '../lib/schedule'
import type { NewSchedule, Schedule } from '../services/plan.service'

const PROBLEM_ID = 'plan-amount-problem'

interface MonthlyAmountFormProps {
  title: string
  closeTo: string
  /** `¿Cuánto al mes?` */
  question: string
  currency: string
  /** What it changes. Without it, it is something new. */
  schedule?: Schedule
  /** The month the person came from: `2026-12`. */
  viewed: string
  /** The annual goals repeat every year and have no last month. */
  hasLastMonth?: boolean
  submitLabel: string
  onSubmit: (schedule: NewSchedule) => void
  isPending: boolean
  error: Error | null
  /** Before and after the months. */
  children?: ReactNode
  after?: ReactNode
  /** What saving would do, right above the button. */
  summary?: (amount: number, month: string) => ReactNode
}

/** How much, since which month and until when: what budgets, goals, savings and income have in common. */
export function MonthlyAmountForm({
  title,
  closeTo,
  question,
  currency,
  schedule,
  viewed,
  hasLastMonth = true,
  submitLabel,
  onSubmit,
  isPending,
  error,
  children,
  after,
  summary,
}: MonthlyAmountFormProps) {
  // Only what was touched: the rest follows the schedule, which can open from the cache and reload.
  const [typed, setTyped] = useState<string | null>(null)
  const [chosenMonth, setChosenMonth] = useState(viewed)
  const [chosenLast, setLastMonth] = useState<string | null>()
  const [isChoosingLast, setIsChoosingLast] = useState(false)
  const [wasSent, setWasSent] = useState(false)

  const lastMonth = chosenLast === undefined ? (schedule?.lastMonth ? toMonth(schedule.lastMonth) : null) : chosenLast
  const choices = startChoices(viewed, schedule?.startMonth, lastMonth)
  // Ending it sooner can leave the chosen month out.
  const month = choices.includes(chosenMonth) ? chosenMonth : choices[0]
  const text = typed ?? (schedule ? formatMoney(amountIn(schedule, month)) : '')
  const amount = parseMoney(text)
  const isValid = amount !== null && amount > 0
  const later = schedule && changeAfter(schedule, month)
  const startLabel = schedule ? 'El cambio empieza en' : 'Empieza en'

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setWasSent(true)
        if (isValid) onSubmit({ amount, month, lastMonth })
      }}
    >
      <PageHeader title={title} back={{ to: closeTo, label: 'Cerrar sin guardar', close: true }}>
        <AmountInput
          label={question}
          currency={currency}
          value={text}
          onChange={setTyped}
          autoFocus={!schedule}
          problemId={wasSent && !isValid ? PROBLEM_ID : undefined}
        />
      </PageHeader>

      <FormBody>
        {children}
        <div>
          <h2 aria-hidden="true" className="mb-2 font-bold">
            {startLabel}
          </h2>
          <PillGroup
            label={startLabel}
            options={choices.map((value) => ({ value, label: nameMonth(value) }))}
            value={month}
            onChange={setChosenMonth}
          />
          {later && (
            <p className="mt-2 text-nota text-tinta-suave">
              Desde {nameMonth(toMonth(later.fromMonth)).toLowerCase()} se mantiene el cambio que ya tenías a{' '}
              {formatMoney(later.amount)}.
            </p>
          )}
        </div>
        {hasLastMonth && (
          <div>
            <h2 aria-hidden="true" className="mb-2 font-bold">
              Se repite
            </h2>
            <PillGroup
              label="Se repite"
              options={[
                { value: 'forever', label: 'Cada mes' },
                { value: 'until', label: 'Hasta un mes' },
              ]}
              value={lastMonth ? 'until' : 'forever'}
              onChange={(value) => {
                if (value === 'forever') setLastMonth(null)
                else setIsChoosingLast(true)
              }}
            />
            {lastMonth && (
              <Button className="mt-2 w-full" onClick={() => setIsChoosingLast(true)}>
                <CalendarDays aria-hidden="true" size={18} />
                <span>
                  <span className="sr-only">Último mes: </span>
                  {formatMonth(lastMonth)}
                </span>
              </Button>
            )}
            <MonthSheet
              title="¿Cuál es el último mes?"
              open={isChoosingLast}
              onClose={() => setIsChoosingLast(false)}
              value={lastMonth ?? month}
              min={startChoices(viewed, schedule?.startMonth)[0]}
              max={monthLimits().max}
              onChange={(value) => {
                setLastMonth(value)
                setIsChoosingLast(false)
              }}
            />
          </div>
        )}
        {after}
      </FormBody>

      <FormFooter>
        {isValid && summary?.(amount, month)}
        {wasSent && !isValid && (
          <p id={PROBLEM_ID} role="alert" className="mb-3 font-semibold text-exceso">
            Escribe un monto mayor que cero
          </p>
        )}
        <FormError error={error} />
        <Button type="submit" variant="principal" size="lg" className="h-14.5 w-full" disabled={isPending}>
          {submitLabel}
        </Button>
      </FormFooter>
    </form>
  )
}
