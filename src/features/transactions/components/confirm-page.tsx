import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TRANSACTIONS_PATH } from '@/app/layout/nav-items'
import { Button } from '@/components/ui/button'
import { OptionList } from '@/components/ui/option-list'
import { PillGroup } from '@/components/ui/pill-group'
import { BalanceChange } from '@/features/wallets/components/wallet-card'
import { getPaymentDay } from '@/features/wallets/lib/billing-cycle'
import { AmountInput } from '@/shared/components/amount-input'
import { Box } from '@/shared/components/box'
import { Coin } from '@/shared/components/coin'
import { DateField } from '@/shared/components/date-field'
import { FormError } from '@/shared/components/form-error'
import { FormBody, FormFooter } from '@/shared/components/form-layout'
import { PageHeader } from '@/shared/components/page-header'
import { describeDay, formatDay, formatShortWeekday, today } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import type { FormOptions } from '../hooks/use-form-options'
import { useTransactionMutation } from '../hooks/use-transactions'
import { draftFrom, resolveDraft, type Draft } from '../lib/draft'
import { methodSource, walletSource } from '../lib/sources'
import { confirmTransaction, type Confirmation, type Transaction } from '../services/transactions.service'
import { FormOptionsGate } from './form-options-gate'
import { TransactionGate } from './transaction-gate'

const PROBLEM_ID = 'confirm-problem'

/** What was planned happened: with which amount, when and paid with what. */
export function ConfirmPage() {
  return (
    <TransactionGate title="Confirmar" allows={['Planned']}>
      {(transaction) => (
        <FormOptionsGate title="Confirmar" closeTo={TRANSACTIONS_PATH}>
          {(options) => <ConfirmForm key={transaction.transactionId} transaction={transaction} options={options} />}
        </FormOptionsGate>
      )}
    </TransactionGate>
  )
}

function ConfirmForm({ transaction, options }: { transaction: Transaction; options: FormOptions }) {
  const navigate = useNavigate()
  const { search } = useLocation()
  const { type, category, description, amount: plannedAmount, transactionDate: plannedDay } = transaction
  const isExpense = type === 'Expense'
  const now = today()
  // Before its day, "the planned day" is still in the future: it can only have happened today or before.
  const isPlannedDayPast = plannedDay < now

  const [draft, setDraft] = useState<Draft>(() => ({ ...draftFrom(transaction), day: isPlannedDayPast ? plannedDay : now }))
  const [when, setWhen] = useState<'planned' | 'today' | 'other'>(isPlannedDayPast ? 'planned' : 'today')
  const [wasSent, setWasSent] = useState(false)
  const change = (changes: Partial<Draft>) => setDraft((current) => ({ ...current, ...changes }))

  // Confirming follows the rules of something new, not the ones of a plan.
  const { subcategory, amount, currency, method, methods, wallet, wallets, movedWallet, paymentDay, ...resolved } =
    resolveDraft(draft, { type, stage: 'New', options })
  const problem =
    subcategory?.subcategoryId === category.subcategoryId
      ? resolved.problem
      : { text: 'Su categoría está archivada. Edítalo y elige otra.', isUrgent: true }
  const visibleProblem = problem && (wasSent || problem.isUrgent) ? problem.text : null

  const { mutate, isPending, error } = useTransactionMutation(
    (confirmation: Confirmation) => confirmTransaction(transaction.transactionId, confirmation),
    () => navigate({ pathname: TRANSACTIONS_PATH, search }, { replace: true }),
  )

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setWasSent(true)
        if (problem || amount === null) return
        mutate({
          transactionDate: draft.day,
          amount,
          paymentMethodId: method?.paymentMethodId ?? null,
          walletId: wallet?.walletId ?? null,
        })
      }}
    >
      <PageHeader
        title={`Confirmar ${isExpense ? 'gasto' : 'ingreso'}`}
        back={{ to: TRANSACTIONS_PATH + search, label: 'Cerrar sin confirmar', close: true }}
      >
        <AmountInput
          label="¿Cuánto fue al final?"
          currency={currency}
          value={draft.text}
          onChange={(text) => change({ text })}
          autoFocus={false}
          problemId={visibleProblem ? PROBLEM_ID : undefined}
        />
      </PageHeader>

      <FormBody>
        <div className="flex items-center gap-3.5 rounded-[1.375rem] border-2 border-borde px-4 py-3.5">
          <Coin icon={category.icon} color={category.color} face="outline" className="size-12" />
          <div className="min-w-0 leading-snug">
            <p className="text-lg font-bold break-words">{description}</p>
            <p className="text-base">
              Planificaste {formatMoney(plannedAmount)} para {plannedDay === now ? 'hoy' : `el ${describeDay(plannedDay)}`}
            </p>
          </div>
        </div>

        <div>
          <h2 aria-hidden="true" className="mb-2 font-bold">
            ¿Cuándo ocurrió?
          </h2>
          <PillGroup
            label="¿Cuándo ocurrió?"
            options={[
              ...(isPlannedDayPast ? [{ value: 'planned' as const, label: formatShortWeekday(plannedDay) }] : []),
              { value: 'today', label: 'Hoy' },
              { value: 'other', label: 'Otro día' },
            ]}
            value={when}
            onChange={(next) => {
              setWhen(next)
              if (next !== 'other') change({ day: next === 'today' ? now : plannedDay })
            }}
          />
          {when === 'other' && (
            <div className="mt-2">
              <DateField label="Fecha" value={draft.day} onChange={(day) => change({ day })} max={now} />
            </div>
          )}
        </div>

        {isExpense ? (
          <OptionList
            label="¿Con qué pagaste?"
            options={methods.map((option) => {
              const { icon, color, name, description: source } = methodSource(option)
              return {
                value: option.paymentMethodId,
                leading: <Box icon={icon} color={color} className="size-10.5" />,
                title: name,
                description:
                  option.type === 'Credit' ? `Se paga el ${formatDay(getPaymentDay(option, draft.day))}` : source,
              }
            })}
            value={method?.paymentMethodId ?? null}
            onChange={(methodId) => change({ methodId })}
          />
        ) : (
          <OptionList
            label="¿A dónde entró?"
            options={wallets.map((option) => {
              const { icon, color, name, description: balance } = walletSource(option)
              return {
                value: option.walletId,
                leading: <Box icon={icon} color={color} className="size-10.5" />,
                title: name,
                description: balance,
              }
            })}
            value={wallet?.walletId ?? null}
            onChange={(walletId) => change({ walletId })}
          />
        )}
      </FormBody>

      <FormFooter>
        {visibleProblem ? (
          <p id={PROBLEM_ID} role="alert" className="mb-3 font-semibold text-exceso">
            {visibleProblem}
          </p>
        ) : (
          <div className="mb-3 flex min-h-10 items-center gap-3 text-base leading-snug">
            <Coin icon={category.icon} color={category.color} face={paymentDay ? 'half' : 'full'} className="size-10" />
            <p>
              {movedWallet && (
                <>
                  <strong>
                    {isExpense ? 'Sale de' : 'Entra en'} {movedWallet.name}.
                  </strong>{' '}
                  <BalanceChange balance={movedWallet.balance} change={isExpense ? -(amount ?? 0) : (amount ?? 0)} />
                </>
              )}
              {paymentDay && method && (
                <>
                  <strong>Queda por pagar.</strong> Se suma a tu {method.name} del {formatDay(paymentDay)}.
                </>
              )}
            </p>
          </div>
        )}
        <FormError error={error} />
        <Button type="submit" variant="principal" size="lg" className="h-14.5 w-full" disabled={isPending}>
          Confirmar{amount ? ` ${formatMoney(amount)}` : ''}
        </Button>
      </FormFooter>
    </form>
  )
}
