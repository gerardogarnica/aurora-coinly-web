import { useState, type ReactNode } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import type { Category, Subcategory } from '@/features/categories/services/categories.service'
import { BalanceChange } from '@/features/wallets/components/wallet-card'
import { cn } from '@/lib/utils'
import { AmountInput } from '@/shared/components/amount-input'
import { Box } from '@/shared/components/box'
import { Coin } from '@/shared/components/coin'
import { DateField } from '@/shared/components/date-field'
import { FormError } from '@/shared/components/form-error'
import { FormBody, FormFooter } from '@/shared/components/form-layout'
import { formatDay, today } from '@/shared/lib/dates'
import { currencySymbol } from '@/shared/lib/money'
import { MAX_NAME } from '@/shared/lib/name-schema'
import type { FormOptions } from '../hooks/use-form-options'
import { resolveDraft, toRequest, type Draft, type ResolvedDraft, type Stage } from '../lib/draft'
import { methodSource, walletSource } from '../lib/sources'
import type { NewTransaction, Transaction, TransactionType } from '../services/transactions.service'
import { AllCategories, CategoryGrid } from './category-picker'
import { SourceField } from './source-field'

/** `Transaction.MaxNotesLength` in the API. */
const MAX_NOTES = 1000
const PICKING_PARAM = 'categorias'

const PROBLEM_ID = 'transaction-problem'

interface TransactionFormProps {
  type: TransactionType
  stage: Stage
  options: FormOptions
  draft: Draft
  onChange: (changes: Partial<Draft>) => void
  /** The first row of the band: the way out, and the title or the tabs. */
  top: ReactNode
  /** Above the categories. */
  children?: ReactNode
  /** The one being edited. */
  current?: Transaction
  submitLabel: string
  onSubmit: (transaction: NewTransaction) => void
  isPending: boolean
  error: Error | null
}

/** The form of every transaction: recording it, planning it and correcting it. */
export function TransactionForm({
  type,
  stage,
  options,
  draft,
  onChange,
  top,
  children,
  current,
  submitLabel,
  onSubmit,
  isPending,
  error,
}: TransactionFormProps) {
  const picking = usePicking()
  const [wasSent, setWasSent] = useState(false)
  const [showsNotes, setShowsNotes] = useState(draft.notes !== '')

  const resolved = resolveDraft(draft, { type, stage, options, current })
  const { amount, currency, category, subcategory, categories, subcategories, method, wallet, problem } = resolved
  const isExpense = type === 'Expense'
  const isPlanned = stage === 'Planned'
  const isPaid = stage === 'Paid'
  const visibleProblem = problem && (wasSent || problem.isUrgent) ? problem.text : null

  const amountLabel = isPlanned ? '¿Cuánto será?' : isExpense ? '¿Cuánto gastaste?' : '¿Cuánto recibiste?'
  const choose = (next: Category, found?: Subcategory) =>
    onChange({
      categoryId: next.categoryId,
      // Another category starts with its most used subcategory.
      subcategoryId: found?.subcategoryId ?? (next.categoryId === category?.categoryId ? draft.subcategoryId : null),
    })

  return (
    <>
      {picking.isOpen && (
        <AllCategories
          title={isPlanned ? '¿En qué categoría?' : isExpense ? '¿En qué gastaste?' : '¿De dónde vino?'}
          categories={categories}
          chosen={category}
          onChoose={(next, found) => {
            choose(next, found)
            picking.close()
          }}
          onClose={picking.close}
        />
      )}

      {/* Hidden, not gone: it keeps the focus of the amount from opening the keyboard again. */}
      <form
        noValidate
        hidden={picking.isOpen}
        onSubmit={(event) => {
          event.preventDefault()
          setWasSent(true)
          if (!problem) onSubmit(toRequest(draft, resolved, type, current))
        }}
      >
        <header className="bg-patina">
          <div className="contenedor pt-3 pb-6.5">
            <div className="flex min-h-11 items-center gap-1">{top}</div>
            {isPaid ? (
              <p className="mt-4 text-center text-[clamp(3rem,17vw,5rem)] leading-none font-extrabold tracking-tighter">
                {currencySymbol(currency)}
                {draft.text}
              </p>
            ) : (
              <AmountInput
                label={amountLabel}
                currency={currency}
                value={draft.text}
                onChange={(text) => onChange({ text })}
                autoFocus={!current}
                problemId={visibleProblem ? PROBLEM_ID : undefined}
              />
            )}
          </div>
        </header>

        <FormBody>
          {children}
          <CategoryGrid categories={categories} chosen={category} onChoose={choose} onSeeAll={picking.open} />
          {category && subcategories.length > 1 && (
            <div
              role="group"
              aria-label={`Subcategoría de ${category.name}`}
              className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0"
            >
              {subcategories.map((item) => (
                <button
                  key={item.subcategoryId}
                  type="button"
                  aria-pressed={item === subcategory}
                  onClick={() => onChange({ categoryId: category.categoryId, subcategoryId: item.subcategoryId })}
                  className={cn(
                    'h-11.5 shrink-0 rounded-full border-2 px-3.75 text-base font-semibold whitespace-nowrap transition-colors',
                    item === subcategory ? 'border-tinta bg-tinta text-papel' : 'border-borde hover:border-tinta',
                  )}
                >
                  {item.name}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2">
            {!isPaid && (
              <div className="grid grid-cols-[minmax(0,6fr)_minmax(0,5fr)] gap-2">
                {isExpense ? (
                  <SourceField
                    question={isPlanned ? '¿Con qué pagarás?' : '¿Con qué pagaste?'}
                    kind="method"
                    sources={resolved.methods.map(methodSource)}
                    chosen={method && methodSource(method)}
                    laterLabel={isPlanned ? 'Elegir al pagar' : undefined}
                    onChange={(methodId) => onChange({ methodId })}
                  />
                ) : (
                  <SourceField
                    question={isPlanned ? '¿A dónde entrará?' : '¿A dónde entró?'}
                    kind="wallet"
                    sources={resolved.wallets.map(walletSource)}
                    chosen={wallet && walletSource(wallet)}
                    laterLabel={isPlanned ? 'Elegir al recibir' : undefined}
                    onChange={(walletId) => onChange({ walletId })}
                  />
                )}
                <DateField
                  short
                  label={isPlanned ? 'Fecha prevista' : 'Fecha'}
                  value={draft.day}
                  onChange={(day) => onChange({ day })}
                  min={isPlanned ? today() : undefined}
                  max={isPlanned ? undefined : today()}
                />
              </div>
            )}
            <input
              aria-label="Descripción"
              placeholder={subcategory ? `${subcategory.name} (cambiar descripción)` : 'Descripción'}
              autoComplete="off"
              maxLength={MAX_NAME}
              value={draft.description}
              onChange={(event) => onChange({ description: event.target.value })}
              className="h-12.5 w-full rounded-full border-2 border-borde px-4.5 transition-colors hover:border-tinta-suave"
            />
            {showsNotes ? (
              <textarea
                aria-label="Nota"
                placeholder="Nota"
                rows={2}
                maxLength={MAX_NOTES}
                autoFocus={!current}
                value={draft.notes}
                onChange={(event) => onChange({ notes: event.target.value })}
                className="w-full rounded-3xl border-2 border-borde px-4.5 py-3 transition-colors hover:border-tinta-suave"
              />
            ) : (
              <button
                type="button"
                onClick={() => setShowsNotes(true)}
                className="min-h-11 self-start px-1 text-base font-semibold underline underline-offset-4"
              >
                Agregar una nota
              </button>
            )}
          </div>
        </FormBody>

        <FormFooter>
          {!visibleProblem && <Consequence resolved={resolved} type={type} stage={stage} amount={amount ?? 0} />}
          {visibleProblem && (
            <p id={PROBLEM_ID} role="alert" className="mb-3 font-semibold text-exceso">
              {visibleProblem}
            </p>
          )}
          <FormError error={error} />
          <Button type="submit" variant="principal" size="lg" className="h-14.5 w-full" disabled={isPending}>
            {submitLabel}
          </Button>
        </FormFooter>
      </form>
    </>
  )
}

/** "Ver todas" is a step in the history, so the phone's own back button returns to the form. */
function usePicking() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  return {
    isOpen: searchParams.has(PICKING_PARAM),
    open: () =>
      setSearchParams((params) => {
        params.set(PICKING_PARAM, 'todas')
        return params
      }),
    close: () => {
      // `default` is the first page of the visit: there is nothing of ours to go back to.
      if (location.key !== 'default') return navigate(-1)
      setSearchParams(
        (params) => {
          params.delete(PICKING_PARAM)
          return params
        },
        { replace: true },
      )
    },
  }
}

interface ConsequenceProps {
  resolved: ResolvedDraft
  type: TransactionType
  stage: Stage
  amount: number
}

/** What saving will do, next to the button that does it. */
function Consequence({ resolved, type, stage, amount }: ConsequenceProps) {
  const { category, method, movedWallet, paymentDay } = resolved

  const coin = (face: 'full' | 'half' | 'outline') =>
    category && <Coin icon={category.icon} color={category.color} face={face} className="size-10" />

  let leading: ReactNode = null
  let text: ReactNode = null
  if (stage === 'Paid') {
    text = 'Ya está pagado, así que el monto, la fecha y la cuenta no cambian. Para corregirlos, anúlalo y regístralo de nuevo.'
  } else if (stage === 'Planned') {
    leading = coin('outline')
    text = (
      <>
        <strong>Aún no mueve tu dinero.</strong> Lo confirmas cuando ocurra.
      </>
    )
  } else if (paymentDay && method) {
    leading = coin('half')
    text =
      paymentDay < today() ? (
        <>
          <strong>Queda por pagar.</strong> Tocaba pagarlo el {formatDay(paymentDay)}.
        </>
      ) : (
        <>
          <strong>Queda por pagar.</strong> Se suma a tu {method.name} del {formatDay(paymentDay)}.
        </>
      )
  } else if (movedWallet) {
    leading =
      type === 'Income' ? <Box icon={movedWallet.icon} color={movedWallet.color} className="size-10" /> : coin('full')
    text = (
      <>
        <strong>
          {type === 'Income' ? 'Entra en' : 'Sale de'} {movedWallet.name}.
        </strong>{' '}
        <BalanceChange balance={movedWallet.balance} change={type === 'Income' ? amount : -amount} />
      </>
    )
  }
  if (!text) return null

  return (
    <div className="mb-3 flex min-h-10 items-center gap-3 text-base leading-snug">
      {leading}
      <p>{text}</p>
    </div>
  )
}
