import { useState, type ReactNode } from 'react'
import { ArrowLeft, Ban, Pencil, Trash2, Undo2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { TRANSACTIONS_PATH } from '@/app/layout/nav-items'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { IconLink } from '@/components/ui/icon-button'
import { cn } from '@/lib/utils'
import { ApiError } from '@/shared/api/api-client'
import { Coin } from '@/shared/components/coin'
import { ConfirmSheet } from '@/shared/components/confirm-sheet'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { MessageState } from '@/shared/components/message-state'
import { Money } from '@/shared/components/money'
import { QueryError } from '@/shared/components/query-error'
import { describeDay } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { confirmTransactionPath, editTransactionPath, payPath } from '../constants/paths'
import { useTransaction, useTransactionMutation } from '../hooks/use-transactions'
import { describeStatus, FACE } from '../lib/describe'
import { discardTransaction, undoPayment, voidTransaction, type Transaction } from '../services/transactions.service'

interface TransactionDetailProps {
  id: string
  /** The same one from the list, if it is there. */
  known?: Transaction
  /** The filters of the address. */
  search: string
}

/** One transaction: its own screen on a phone, a panel next to the list on a desktop. */
export function TransactionDetail({ id, known, search }: TransactionDetailProps) {
  const query = useTransaction(id, known)
  const back = { pathname: TRANSACTIONS_PATH, search }

  if (query.data) return <Detail transaction={query.data} search={search} />

  if (query.error instanceof ApiError && query.error.status === 404) {
    return (
      <MessageState
        title="Ese movimiento ya no existe"
        action={
          <Link to={back} className={buttonVariants()}>
            Ver tus movimientos
          </Link>
        }
      />
    )
  }
  return (
    <div className="pt-3">
      <IconLink to={back} icon={ArrowLeft} label="Volver a movimientos" className="-ml-3 lg:hidden" />
      {query.isError ? <QueryError title="No pudimos cargar el movimiento" query={query} /> : <ListSkeleton rows={4} />}
    </div>
  )
}

function Detail({ transaction, search }: { transaction: Transaction; search: string }) {
  const { category, status, type, amount, currency, description, paymentMethod, wallet, notes } = transaction
  const isVoided = status === 'Voided'

  return (
    <article aria-label={description}>
      <header className="-mx-5 bg-patina px-5 pt-3 pb-6.5 lg:mx-0 lg:bg-transparent lg:p-0">
        <IconLink
          to={{ pathname: TRANSACTIONS_PATH, search }}
          icon={ArrowLeft}
          label="Volver a movimientos"
          className="-ml-3 lg:hidden"
        />
        <div className="mt-1 flex items-center gap-4.5 lg:mt-0">
          <Coin icon={category.icon} color={category.color} face={FACE[status]} className="size-22 max-[359px]:size-16 lg:size-18" />
          <div className="min-w-0">
            <h2 className="text-xl leading-tight font-semibold break-words">{description}</h2>
            <Money
              amount={amount}
              symbol
              currency={currency}
              className={cn(
                'text-[clamp(2rem,13vw,3.25rem)] leading-[1.05] font-extrabold tracking-tighter lg:text-[2.75rem]',
                isVoided && 'line-through',
              )}
            />
          </div>
        </div>
      </header>

      <dl className="pt-2 lg:pt-2.5">
        <Fact label="Estado">{describeStatus(transaction)}</Fact>
        <Fact label="Categoría">
          {category.categoryName}, {category.subcategoryName}
        </Fact>
        {type === 'Expense' && <Fact label="Método">{paymentMethod?.name ?? 'Lo eliges al confirmar'}</Fact>}
        {wallet && <Fact label={type === 'Income' ? 'Entró en' : 'Salió de'}>{wallet.name}</Fact>}
        {type === 'Income' && !wallet && <Fact label="Cuenta">La eliges al confirmar</Fact>}
        <Fact label={status === 'Planned' ? 'Previsto para' : 'Fecha'}>{describeDay(transaction.transactionDate)}</Fact>
        {notes && <Fact label="Nota">{notes}</Fact>}
      </dl>

      <div className="flex flex-col gap-2 pt-6">
        {isVoided ? (
          <p className="text-tinta-suave">No cuenta en tus gastos ni en tus saldos. Queda aquí como registro.</p>
        ) : (
          <Actions transaction={transaction} search={search} />
        )}
      </div>
    </article>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b-2 border-patina-clara py-3.25">
      <dt className="shrink-0 text-tinta-suave">{label}</dt>
      <dd className="min-w-0 text-right font-semibold break-words whitespace-pre-line">{children}</dd>
    </div>
  )
}

/** What voiding does to the money, in one sentence. */
function describeVoid({ status, type, amount, wallet }: Transaction): string {
  const money = formatMoney(amount)
  const movement =
    status !== 'Paid' || !wallet
      ? ''
      : type === 'Income'
        ? `Los ${money} salen de ${wallet.name}. `
        : `Los ${money} vuelven a ${wallet.name}. `
  return `${movement}Deja de contar como ${type === 'Income' ? 'ingreso' : 'gasto'}, pero lo sigues encontrando con el filtro «Mostrar anulados».`
}

function Actions({ transaction, search }: { transaction: Transaction; search: string }) {
  const { transactionId: id, status, description, amount, paymentMethod, wallet } = transaction
  const navigate = useNavigate()
  const [asking, setAsking] = useState<'void' | 'discard' | 'undo' | null>(null)
  const close = () => setAsking(null)

  const voiding = useTransactionMutation(() => voidTransaction(id))
  const undoing = useTransactionMutation(() => undoPayment(id))
  const discarding = useTransactionMutation(
    () => discardTransaction(id),
    () => navigate({ pathname: TRANSACTIONS_PATH, search }, { replace: true }),
    id,
  )
  const isPlanned = status === 'Planned'
  const wide = cn(buttonVariants({ variant: 'principal', size: 'lg' }), 'text-cuerpo')

  return (
    <>
      {isPlanned && (
        <Link to={{ pathname: confirmTransactionPath(id), search }} className={wide}>
          Confirmar
        </Link>
      )}
      {status === 'Pending' && paymentMethod && (
        <Link to={payPath(paymentMethod.paymentMethodId, id)} className={wide}>
          Pagar ahora
        </Link>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Link to={{ pathname: editTransactionPath(id), search }} className={cn(buttonVariants(), 'h-12')}>
          <Pencil aria-hidden="true" size={18} />
          Editar
        </Link>
        <Button className="h-12" onClick={() => setAsking(isPlanned ? 'discard' : 'void')}>
          {isPlanned ? <Trash2 aria-hidden="true" size={18} /> : <Ban aria-hidden="true" size={18} />}
          {isPlanned ? 'Eliminar' : 'Anular'}
        </Button>
      </div>
      {status === 'Paid' && paymentMethod?.type === 'Credit' && (
        <Button className="h-12" onClick={() => setAsking('undo')}>
          <Undo2 aria-hidden="true" size={18} />
          Deshacer el pago
        </Button>
      )}

      <ConfirmSheet
        title={`¿Anular ${description}?`}
        description={describeVoid(transaction)}
        confirmLabel="Anular"
        open={asking === 'void'}
        onClose={() => {
          close()
          voiding.reset()
        }}
        onConfirm={() => voiding.mutate(undefined, { onSuccess: close })}
        isPending={voiding.isPending}
        error={voiding.error}
      />
      <ConfirmSheet
        title={`¿Eliminar ${description}?`}
        description="Se borra del todo. Como aún no ocurrió, tus saldos no cambian."
        confirmLabel="Eliminar"
        open={asking === 'discard'}
        onClose={() => {
          close()
          discarding.reset()
        }}
        onConfirm={() => discarding.mutate()}
        isPending={discarding.isPending}
        error={discarding.error}
      />
      <ConfirmSheet
        title="¿Deshacer el pago?"
        description={`Los ${formatMoney(amount)} vuelven a ${wallet?.name}, y ${description} queda otra vez por pagar.`}
        confirmLabel="Deshacer"
        open={asking === 'undo'}
        onClose={() => {
          close()
          undoing.reset()
        }}
        onConfirm={() => undoing.mutate(undefined, { onSuccess: close })}
        isPending={undoing.isPending}
        error={undoing.error}
      />
    </>
  )
}
