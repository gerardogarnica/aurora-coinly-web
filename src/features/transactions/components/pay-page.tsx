import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { WalletCard, WalletSheet } from '@/features/wallets/components/wallet-card'
import { METHODS_PATH } from '@/features/wallets/constants/paths'
import { useMethods, useWallets } from '@/features/wallets/hooks/use-wallets'
import type { PaymentMethod } from '@/features/wallets/services/methods.service'
import type { Wallet } from '@/features/wallets/services/wallets.service'
import { Coin } from '@/shared/components/coin'
import { DateField } from '@/shared/components/date-field'
import { FormError } from '@/shared/components/form-error'
import { FormBody, FormFooter } from '@/shared/components/form-layout'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { MessageState } from '@/shared/components/message-state'
import { Money } from '@/shared/components/money'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'
import { formatDay, today } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { plural } from '@/shared/lib/plural'
import { describeTotals, sumByCurrency } from '@/shared/lib/sum-by-currency'
import { PAY_PARAM, transactionPath } from '../constants/paths'
import { usePendingTransactions, useTransactionMutation } from '../hooks/use-transactions'
import { groupByDue, type Due } from '../lib/dues'
import { payTransactions, type Payment, type Transaction } from '../services/transactions.service'

const PROBLEM_ID = 'pay-problem'

/** Pays several credit purchases at once, as the card's bill does. */
export function PayPage() {
  const [searchParams] = useSearchParams()
  const methodId = searchParams.get(PAY_PARAM.method) ?? ''
  const onlyId = searchParams.get(PAY_PARAM.transaction)
  const closeTo = onlyId ? transactionPath(onlyId) : METHODS_PATH

  const methodsQuery = useMethods()
  const walletsQuery = useWallets()
  const pendingQuery = usePendingTransactions()
  const failed = [methodsQuery, walletsQuery, pendingQuery].find((query) => query.isError && !query.data)

  const method = methodsQuery.data?.find((item) => item.paymentMethodId === methodId)
  const dues = groupByDue(pendingQuery.data ?? [], methodId)
  const isReady = methodsQuery.data && walletsQuery.data && pendingQuery.data

  if (isReady && method && dues.length > 0) {
    return (
      <PayForm
        method={method}
        methods={methodsQuery.data}
        dues={dues}
        // Savings can't pay.
        wallets={walletsQuery.data.filter((wallet) => !wallet.isArchived && wallet.type === 'Daily')}
        onlyId={onlyId}
        closeTo={closeTo}
      />
    )
  }

  return (
    <>
      <PageHeader title={method ? `Pagar ${method.name}` : 'Pagar'} back={{ to: closeTo, label: 'Cerrar', close: true }} />
      <div className="contenedor pt-4">
        {failed && <QueryError title="No pudimos cargar lo que debes" query={failed} />}
        {!failed && !isReady && <ListSkeleton rows={3} />}
        {isReady && <MessageState title={method ? `No debes nada con ${method.name}` : 'Ese método de pago ya no existe'} />}
      </div>
    </>
  )
}

/** What is already late or, without that, the next payment. */
function getFirstDues(dues: Due[]): Due[] {
  const overdue = dues.filter((due) => due.day < today())
  return overdue.length > 0 ? overdue : dues.slice(0, 1)
}

interface PayFormProps {
  method: PaymentMethod
  methods: PaymentMethod[]
  dues: Due[]
  wallets: Wallet[]
  /** Start with only this purchase. */
  onlyId: string | null
  closeTo: string
}

function PayForm({ method, methods, dues, wallets, onlyId, closeTo }: PayFormProps) {
  const navigate = useNavigate()
  const everything = dues.flatMap((due) => due.transactions)
  const idsOf = (list: Due[]) => list.flatMap((due) => due.transactions.map((transaction) => transaction.transactionId))

  const [inSight] = useState(() => {
    const onlyDue = dues.filter((due) => due.transactions.some((transaction) => transaction.transactionId === onlyId))
    return (onlyDue.length > 0 ? onlyDue : getFirstDues(dues)).map((due) => due.day)
  })
  const [checkedIds, setCheckedIds] = useState(
    () => new Set(everything.some(({ transactionId }) => transactionId === onlyId) && onlyId ? [onlyId] : idsOf(getFirstDues(dues))),
  )
  const [walletId, setWalletId] = useState(() => methods.find((item) => item.isDefault)?.wallet?.walletId)
  const [day, setDay] = useState(today)
  const [isChoosing, setIsChoosing] = useState(false)
  const [wasSent, setWasSent] = useState(false)

  const checked = everything.filter((transaction) => checkedIds.has(transaction.transactionId))
  const totals = sumByCurrency(checked)
  const currency = (totals[0] ?? everything[0]).currency
  const total = totals[0]?.amount ?? 0
  const options = wallets.filter((wallet) => wallet.currencyCode === currency)
  const wallet = options.find((item) => item.walletId === walletId) ?? options[0]
  const lastPurchase = checked.reduce((latest, { transactionDate }) => (transactionDate > latest ? transactionDate : latest), '')

  const problem =
    checked.length === 0
      ? 'Elige qué pagas'
      : totals.length > 1
        ? 'Paga por separado lo que está en otra moneda'
        : !wallet
          ? 'No tienes una cuenta del día a día en esa moneda'
          : day < lastPurchase
            ? `Compraste algo el ${formatDay(lastPurchase)}: el pago no puede ser anterior`
            : !wallet.allowNegative && total > wallet.balance
              ? `No alcanza: en ${wallet.name} hay ${formatMoney(wallet.balance)}`
              : null
  // With nothing checked there is nothing wrong yet; the rest is worth saying at once.
  const visibleProblem = wasSent || checked.length > 0 ? problem : null

  const { mutate, isPending, error } = useTransactionMutation(
    (payment: Payment) => payTransactions(payment),
    () => navigate(closeTo, { replace: true }),
  )

  const toggle = (ids: string[], isChecked: boolean) =>
    setCheckedIds((current) => {
      const next = new Set(current)
      for (const id of ids) {
        if (isChecked) next.add(id)
        else next.delete(id)
      }
      return next
    })

  const checkedDays = [...new Set(checked.map((transaction) => transaction.maxPaymentDate))].sort()
  const caption =
    checkedDays.length === 0
      ? 'Elige qué pagas'
      : checkedDays.length > 1
        ? 'De varias fechas de pago'
        : `${checkedDays[0] < today() ? 'Venció' : 'Vence'} el ${formatDay(checkedDays[0])}`

  const visibleDues = dues.filter((due) => inSight.includes(due.day))
  const laterDues = dues.filter((due) => !inSight.includes(due.day))
  const visibleIds = idsOf(visibleDues)
  const allChecked = visibleIds.every((id) => checkedIds.has(id))

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setWasSent(true)
        if (problem || !wallet) return
        mutate({
          transactionIds: checked.map((transaction) => transaction.transactionId),
          walletId: wallet.walletId,
          paymentDate: day,
        })
      }}
    >
      <PageHeader title={`Pagar ${method.name}`} back={{ to: closeTo, label: 'Cerrar sin pagar', close: true }}>
        <p className="mt-4 text-center font-medium">{caption}</p>
        <Money
          amount={total}
          symbol
          currency={currency}
          className="block text-center text-[clamp(3rem,17vw,5rem)] leading-none font-extrabold tracking-tighter"
        />
      </PageHeader>

      <FormBody>
        <section aria-label="Compras">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <h2 className="text-[1.1875rem] font-bold">{plural(visibleIds.length, 'compra')}</h2>
            {visibleIds.length > 1 && (
              <button
                type="button"
                onClick={() => toggle(visibleIds, !allChecked)}
                className="min-h-11 text-base font-semibold underline underline-offset-4"
              >
                {allChecked ? 'Quitar todas' : 'Marcar todas'}
              </button>
            )}
          </div>
          {visibleDues.map((due) => (
            <Purchases key={due.day} due={due} checkedIds={checkedIds} onToggle={toggle} />
          ))}
          {laterDues.map((due) => (
            <details key={due.day} className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-semibold [&::-webkit-details-marker]:hidden">
                Lo que {due.day < today() ? 'venció' : 'vence'} el {formatDay(due.day)} (
                {describeTotals(sumByCurrency(due.transactions))})
                <ChevronDown aria-hidden="true" size={20} className="shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <Purchases due={due} checkedIds={checkedIds} onToggle={toggle} />
            </details>
          ))}
        </section>

        <div className="flex flex-col gap-2 border-t-2 border-patina-clara pt-4">
          {wallet && <WalletCard label="Sale de" wallet={wallet} change={-total} onClick={() => setIsChoosing(true)} />}
          <DateField label="Fecha del pago" value={day} onChange={setDay} min={lastPurchase || undefined} max={today()} />
        </div>
      </FormBody>

      <FormFooter>
        <p className="mb-3.5 text-base">Ya contaban como gasto cuando compraste: pagar no suma otro.</p>
        {visibleProblem && (
          <p id={PROBLEM_ID} role="alert" className="mb-3 font-semibold text-exceso">
            {visibleProblem}
          </p>
        )}
        <FormError error={error} />
        <Button
          type="submit"
          variant="principal"
          size="lg"
          className="h-14.5 w-full"
          disabled={isPending}
          aria-describedby={visibleProblem ? PROBLEM_ID : undefined}
        >
          Pagar{total > 0 ? ` ${formatMoney(total)}` : ''}
        </Button>
      </FormFooter>

      <WalletSheet
        title="¿De dónde sale?"
        open={isChoosing}
        onClose={() => setIsChoosing(false)}
        wallets={options}
        chosen={wallet}
        onChoose={(next) => {
          setWalletId(next.walletId)
          setIsChoosing(false)
        }}
      />
    </form>
  )
}

interface PurchasesProps {
  due: Due
  checkedIds: Set<string>
  onToggle: (ids: string[], isChecked: boolean) => void
}

function Purchases({ due, checkedIds, onToggle }: PurchasesProps) {
  return (
    <ul>
      {due.transactions.map(({ transactionId: id, category, description, transactionDate, amount, currency }: Transaction) => {
        const isChecked = checkedIds.has(id)
        return (
          <li key={id}>
            <label className="-mx-3 flex min-h-14.5 cursor-pointer items-center gap-3 rounded-2xl px-3 transition-colors hover:bg-patina-clara/60 has-focus-visible:outline-3 has-focus-visible:outline-tinta">
              <input
                type="checkbox"
                checked={isChecked}
                onChange={(event) => onToggle([id], event.target.checked)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="grid size-7 shrink-0 place-items-center rounded-[0.5625rem] border-2 border-tinta bg-papel text-papel transition-colors peer-checked:bg-tinta"
              >
                <Check size={17} strokeWidth={3.4} />
              </span>
              <Coin icon={category.icon} color={category.color} face="half" />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block font-semibold break-words">{description}</span>
                <span className="text-nota text-tinta-suave">{formatDay(transactionDate)}</span>
              </span>
              <Money amount={amount} currency={currency} className="text-lg" />
            </label>
          </li>
        )
      })}
    </ul>
  )
}
