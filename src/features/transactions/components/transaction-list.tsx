import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'
import { Coin } from '@/shared/components/coin'
import { Money } from '@/shared/components/money'
import { formatWeekday, today } from '@/shared/lib/dates'
import { describeTotals, sumByCurrency } from '@/shared/lib/sum-by-currency'
import { confirmTransactionPath, transactionPath } from '../constants/paths'
import { describeInList, FACE, isDue, STATUS_LABEL } from '../lib/describe'
import type { TransactionGroups } from '../lib/group'
import type { Transaction } from '../services/transactions.service'

interface TransactionListProps {
  groups: TransactionGroups
  /** The filters of the address, which the links keep. */
  search: string
  /** The one the address names. */
  selectedId?: string
  /** The one the desktop panel shows. */
  shownId?: string
}

const HEADING_CLASS = 'flex justify-between gap-3 text-nota font-semibold text-tinta-suave'

/** What is yet to happen and then each day, the latest first. */
export function TransactionList({ groups: { planned, days }, ...rowProps }: TransactionListProps) {
  return (
    <>
      {planned.length > 0 && (
        <section aria-label="Por ocurrir" className="pb-2">
          <h2 className={HEADING_CLASS}>Por ocurrir</h2>
          <Rows transactions={planned} {...rowProps} />
        </section>
      )}
      {days.map(({ day, transactions }) => {
        const label = `${day === today() ? 'Hoy, ' : ''}${day === today() ? formatWeekday(day).toLowerCase() : formatWeekday(day)}`
        const spent = sumByCurrency(transactions.filter(({ type, status }) => type === 'Expense' && status !== 'Voided'))
        return (
          <section key={day} aria-label={label} className="border-patina-clara pb-2 not-first:border-t-2 not-first:pt-3">
            <h2 className={HEADING_CLASS}>
              {label}
              {spent.length > 0 && <span>Gastaste {describeTotals(spent)}</span>}
            </h2>
            <Rows transactions={transactions} {...rowProps} />
          </section>
        )
      })}
    </>
  )
}

function Rows({ transactions, ...rowProps }: { transactions: Transaction[] } & Omit<TransactionListProps, 'groups'>) {
  return (
    <ul>
      {transactions.map((transaction) => (
        <Row key={transaction.transactionId} transaction={transaction} {...rowProps} />
      ))}
    </ul>
  )
}

function Row({ transaction, search, selectedId, shownId }: { transaction: Transaction } & Omit<TransactionListProps, 'groups'>) {
  const { transactionId: id, category, status, type, amount, currency, description, isOverdue } = transaction
  const isShown = id === shownId
  const isVoided = status === 'Voided'
  const canConfirm = isDue(transaction)
  const money = (
    <Money
      amount={amount}
      currency={currency}
      income={type === 'Income' && !isVoided}
      className={cn(!canConfirm && 'text-lg', isVoided && 'text-tinta-suave line-through')}
    />
  )

  return (
    <li
      className={cn(
        '-mx-3 flex items-center gap-3 rounded-2xl px-3 transition-colors',
        isShown ? 'lg:bg-patina-clara' : 'hover:bg-patina-clara/60',
      )}
    >
      <Link
        to={{ pathname: transactionPath(id), search }}
        aria-current={id === selectedId ? 'true' : undefined}
        className="flex min-h-14.5 min-w-0 flex-1 items-center gap-3 rounded-2xl"
      >
        <Coin
          icon={category.icon}
          color={category.color}
          face={FACE[status]}
          className={cn(isVoided && 'opacity-45')}
        />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block font-semibold break-words">{description}</span>
          <span className={cn('text-nota', isOverdue && status === 'Pending' ? 'font-semibold text-exceso' : 'text-tinta-suave')}>
            {canConfirm && <span className="text-tinta">{money}, </span>}
            {describeInList(transaction)}
            {!isVoided && <span className="sr-only">. {STATUS_LABEL[status]}</span>}
          </span>
        </span>
        {!canConfirm && money}
      </Link>
      {canConfirm && (
        <Link
          to={{ pathname: confirmTransactionPath(id), search }}
          aria-label={`Confirmar ${description}`}
          className={buttonVariants({ variant: 'principal' })}
        >
          Confirmar
        </Link>
      )}
    </li>
  )
}
