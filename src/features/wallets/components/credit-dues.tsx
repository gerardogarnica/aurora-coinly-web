import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { payPath } from '@/features/transactions/constants/paths'
import { groupByDue } from '@/features/transactions/lib/dues'
import { dayBefore, formatDay, today } from '@/shared/lib/dates'
import { usePendingTransactions } from '@/features/transactions/hooks/use-transactions'
import { describeTotals, sumByCurrency } from '@/shared/lib/sum-by-currency'
import { getStatements, type Statement } from '../lib/billing-cycle'
import type { PaymentMethod } from '../services/methods.service'
import { BillingTimeline } from './billing-timeline'

function describeDue(due: string, [closed, open]: [Statement, Statement], now: string) {
  if (due < now) return { note: 'Ya venció', isOverdue: true }
  if (due === open.payment) return { note: `Suma compras hasta el ${formatDay(dayBefore(open.cutoff))}` }
  return due === closed.payment ? { note: 'Ya cerró' } : { note: null }
}

/** The cycle of a credit method and what is owed on each payment date. */
export function CreditDues({ method }: { method: PaymentMethod }) {
  const { data: pending, isError, isFetching, refetch } = usePendingTransactions()
  const now = today()
  const statements = getStatements(method.statementCutoffDay ?? 1, method.suggestedPaymentDay ?? 1, now)

  const dues = groupByDue(pending ?? [], method.paymentMethodId)

  return (
    <>
      <BillingTimeline statements={statements} today={now} />
      {isError && !pending && (
        <div role="alert" className="flex items-center gap-3 py-2">
          <p className="min-w-0 flex-1 text-tinta-suave">No pudimos cargar lo que debes con {method.name}.</p>
          <Button onClick={() => refetch()} disabled={isFetching}>
            Reintentar
          </Button>
        </div>
      )}
      {pending && dues.length === 0 && (
        <p className="py-2 text-tinta-suave">
          No debes nada. Lo que compres hoy lo pagas el {formatDay(statements[1].payment)}.
        </p>
      )}
      <ul>
        {dues.map(({ day: due, transactions }, index) => {
          const { note, isOverdue } = describeDue(due, statements, now)
          return (
            <li key={due} className="flex min-h-14 items-center gap-3">
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block font-semibold">
                  {isOverdue ? 'Tocaba pagar' : 'Pagas'} el {formatDay(due)}
                </span>
                {note && (
                  <span className={isOverdue ? 'text-nota font-semibold text-exceso' : 'text-nota text-tinta-suave'}>
                    {note}
                  </span>
                )}
              </span>
              <span className="text-lg font-bold">{describeTotals(sumByCurrency(transactions))}</span>
              {/* Only on the next payment: paying that one leaves the button on the following. */}
              {index === 0 && (
                <Link
                  to={payPath(method.paymentMethodId)}
                  aria-label={`Pagar ${method.name}`}
                  className={buttonVariants({ variant: 'principal' })}
                >
                  Pagar
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
