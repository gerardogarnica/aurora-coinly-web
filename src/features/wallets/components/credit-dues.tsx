import { Money } from '@/shared/components/money'
import { formatDay, parseDay, toDay, today } from '@/shared/lib/dates'
import { usePendingTransactions } from '../hooks/use-wallets'
import { getStatements, type Statement } from '../lib/billing-cycle'
import type { PaymentMethod } from '../services/methods.service'
import { BillingTimeline } from './billing-timeline'

function dayBefore(day: string): string {
  const date = parseDay(day)
  date.setDate(date.getDate() - 1)
  return toDay(date)
}

function describeDue(due: string, [closed, open]: [Statement, Statement], now: string) {
  if (due < now) return { note: 'Ya venció', isOverdue: true }
  if (due === open.payment) return { note: `Suma compras hasta el ${formatDay(dayBefore(open.cutoff))}` }
  return due === closed.payment ? { note: 'Ya cerró' } : { note: null }
}

/** The cycle of a credit method and what is owed on each payment date. */
export function CreditDues({ method }: { method: PaymentMethod }) {
  const { data: pending, isError } = usePendingTransactions()
  const now = today()
  const statements = getStatements(method.statementCutoffDay ?? 1, method.suggestedPaymentDay ?? 1, now)

  const cents = new Map<string, number>()
  for (const { paymentMethod, maxPaymentDate, amount } of pending ?? []) {
    if (paymentMethod?.paymentMethodId !== method.paymentMethodId) continue
    cents.set(maxPaymentDate, (cents.get(maxPaymentDate) ?? 0) + Math.round(amount * 100))
  }
  const dues = [...cents].sort(([a], [b]) => a.localeCompare(b))

  return (
    <>
      <BillingTimeline statements={statements} today={now} />
      {isError && <p className="py-2 text-tinta-suave">No pudimos cargar lo que debes con {method.name}.</p>}
      {pending && dues.length === 0 && (
        <p className="py-2 text-tinta-suave">
          No debes nada. Lo que compres hoy lo pagas el {formatDay(statements[1].payment)}.
        </p>
      )}
      <ul>
        {dues.map(([due, total]) => {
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
              <Money amount={total / 100} className="text-lg" />
            </li>
          )
        })}
      </ul>
    </>
  )
}
