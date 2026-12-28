import { useState } from 'react'
import { X } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CATEGORIES_PATH, TRANSACTIONS_PATH } from '@/app/layout/nav-items'
import { buttonVariants } from '@/components/ui/button-variants'
import { IconLink } from '@/components/ui/icon-button'
import { PillGroup } from '@/components/ui/pill-group'
import { NEW_METHOD_PATH, NEW_WALLET_PATH } from '@/features/wallets/constants/paths'
import { cn } from '@/lib/utils'
import { MessageState } from '@/shared/components/message-state'
import { addDays, today } from '@/shared/lib/dates'
import { listPathFor } from '../constants/paths'
import type { FormOptions } from '../hooks/use-form-options'
import { useTransactionMutation } from '../hooks/use-transactions'
import { createDraft, type Draft } from '../lib/draft'
import { createTransaction, planTransaction, type NewTransaction, type TransactionType } from '../services/transactions.service'
import { FormOptionsGate } from './form-options-gate'
import { TransactionForm } from './transaction-form'

type Tab = 'gasto' | 'ingreso' | 'planificar'

const TABS: { value: Tab; label: string }[] = [
  { value: 'gasto', label: 'Gasto' },
  { value: 'ingreso', label: 'Ingreso' },
  { value: 'planificar', label: 'Planificar' },
]
const TAB_PARAM = 'tipo'

export function RegisterPage() {
  return (
    <FormOptionsGate title="Registrar" closeTo={TRANSACTIONS_PATH}>
      {(options) => <RegisterForm options={options} />}
    </FormOptionsGate>
  )
}

/** What is missing before anything can be recorded, and where to create it. */
function getMissing(options: FormOptions, type: TransactionType, isPlanned: boolean) {
  if (!options.categories.some((category) => category.type === type && !category.isArchived)) {
    return {
      title: `Primero necesitas una categoría de ${type === 'Income' ? 'ingreso' : 'gasto'}`,
      to: CATEGORIES_PATH,
      label: 'Ir a categorías',
    }
  }
  if (isPlanned) return null
  if (!options.wallets.some((wallet) => !wallet.isArchived)) {
    return { title: 'Primero necesitas una cuenta', to: NEW_WALLET_PATH, label: 'Crear cuenta' }
  }
  if (type === 'Expense' && !options.methods.some((method) => !method.isArchived)) {
    return { title: 'Primero necesitas un método de pago', to: NEW_METHOD_PATH, label: 'Crear método de pago' }
  }
  return null
}

function RegisterForm({ options }: { options: FormOptions }) {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = TABS.find(({ value }) => value === searchParams.get(TAB_PARAM))?.value ?? 'gasto'

  // The amount, the category and the rest survive a change of tab; the date can't be the same one.
  const [draft, setDraft] = useState<Omit<Draft, 'day'>>(() => createDraft(''))
  const [day, setDay] = useState(today)
  const [expectedDay, setExpectedDay] = useState(() => addDays(today(), 1))
  const [plannedType, setPlannedType] = useState<TransactionType>('Expense')

  const isPlanned = tab === 'planificar'
  const type: TransactionType = isPlanned ? plannedType : tab === 'ingreso' ? 'Income' : 'Expense'
  const noun = type === 'Income' ? 'ingreso' : 'gasto'

  const { mutate, isPending, error, reset } = useTransactionMutation(
    (transaction: NewTransaction) => (isPlanned ? planTransaction(transaction) : createTransaction(transaction)),
    (transaction) => navigate(listPathFor(transaction.transactionDate), { replace: true }),
  )

  const top = (
    <>
      <IconLink to={TRANSACTIONS_PATH} icon={X} label="Cerrar sin guardar" className="-ml-3" />
      <h1 className="sr-only">Registrar {isPlanned ? 'un plan' : `un ${noun}`}</h1>
      <div role="group" aria-label="Qué registras" className="ml-auto flex flex-wrap justify-end gap-0.5 lg:mr-auto">
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === tab}
            onClick={() => {
              reset()
              setSearchParams(value === 'gasto' ? {} : { [TAB_PARAM]: value }, { replace: true })
            }}
            className={cn(
              'h-11 rounded-full px-3.5 text-base font-semibold transition-colors max-[359px]:px-2.75',
              value === tab ? 'bg-tinta text-papel' : 'hover:bg-papel/45',
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  )
  const plannedTypes = isPlanned && (
    <PillGroup
      label="Qué planificas"
      options={[
        { value: 'Expense', label: 'Un gasto' },
        { value: 'Income', label: 'Un ingreso' },
      ]}
      value={plannedType}
      onChange={setPlannedType}
    />
  )

  const missing = getMissing(options, type, isPlanned)
  if (missing) {
    return (
      <>
        <header className="bg-patina">
          <div className="contenedor flex items-center gap-1 pt-3 pb-5">{top}</div>
        </header>
        {plannedTypes && <div className="contenedor pt-4.5">{plannedTypes}</div>}
        <MessageState
          title={missing.title}
          action={
            <Link to={missing.to} className={buttonVariants({ variant: 'principal' })}>
              {missing.label}
            </Link>
          }
        />
      </>
    )
  }

  return (
    <TransactionForm
      type={type}
      stage={isPlanned ? 'Planned' : 'New'}
      options={options}
      draft={{ ...draft, day: isPlanned ? expectedDay : day }}
      onChange={({ day: nextDay, ...changes }) => {
        if (nextDay) (isPlanned ? setExpectedDay : setDay)(nextDay)
        setDraft((current) => ({ ...current, ...changes }))
      }}
      top={top}
      submitLabel={`${isPlanned ? 'Planificar' : 'Guardar'} ${noun}`}
      onSubmit={mutate}
      isPending={isPending}
      error={error}
    >
      {plannedTypes}
    </TransactionForm>
  )
}
