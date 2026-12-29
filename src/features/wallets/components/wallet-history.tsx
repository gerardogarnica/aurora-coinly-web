import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Sheet } from '@/components/ui/sheet'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { Money } from '@/shared/components/money'
import { QueryError } from '@/shared/components/query-error'
import { formatMonth, formatWeekday, monthsBetween, today, toMonth } from '@/shared/lib/dates'
import { OPERATION } from '../constants/labels'
import { useWalletHistory } from '../hooks/use-wallets'
import type { Wallet, WalletOperation } from '../services/wallets.service'

/** `Wallet.cs` names these itself, in English. */
const API_DESCRIPTIONS = ['Initial balance', 'Transfer', 'Balance adjustment']

function getTitle({ type, description, amount, counterpartWallet }: WalletOperation): string {
  if (counterpartWallet) return `${amount < 0 ? 'A' : 'De'} ${counterpartWallet.name}`
  return API_DESCRIPTIONS.includes(description) ? OPERATION[type].label : description
}

/** What moved the balance of a wallet in a month, the latest first. */
export function WalletHistory({ wallet }: { wallet: Wallet }) {
  const [month, setMonth] = useState(() => toMonth(today()))
  const [isChoosing, setIsChoosing] = useState(false)
  const query = useWalletHistory(wallet.walletId, month)

  const operations = (query.data ?? []).toReversed()
  const days = [...new Set(operations.map((operation) => operation.date))]

  return (
    <section aria-label={`Historial de ${wallet.name}`}>
      <h2 className="text-[1.1875rem] font-bold">
        <button type="button" onClick={() => setIsChoosing(true)} className="flex min-h-11 items-center gap-1">
          <span className="sr-only">Cambiar el mes: </span>
          {formatMonth(month)}
          <ChevronDown aria-hidden="true" size={20} />
        </button>
      </h2>

      {query.isPending && <ListSkeleton rows={4} />}
      {query.isError && !query.data && <QueryError title="No pudimos cargar el historial" query={query} />}
      {query.data?.length === 0 && <p className="py-4 text-tinta-suave">Sin movimientos este mes.</p>}

      {days.map((day) => (
        <div key={day} className="border-patina-clara not-first-of-type:border-t-2">
          <h3 className="pt-2 text-nota font-semibold text-tinta-suave">{formatWeekday(day)}</h3>
          <ul>
            {operations
              .filter((operation) => operation.date === day)
              .map((operation) => {
                const { icon: Icon, label } = OPERATION[operation.type]
                const title = getTitle(operation)
                return (
                  <li key={operation.operationId} className="flex min-h-13 items-center gap-3 py-1">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-patina-clara">
                      <Icon aria-hidden="true" size={19} />
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block font-semibold break-words">{title}</span>
                      {title !== label && <span className="text-nota text-tinta-suave">{label}</span>}
                    </span>
                    <Money amount={operation.amount} signed className="text-lg" />
                  </li>
                )
              })}
          </ul>
        </div>
      ))}

      <Sheet title="Ver otro mes" open={isChoosing} onClose={() => setIsChoosing(false)}>
        <ul>
          {monthsBetween(toMonth(wallet.openedOn), toMonth(today())).map((option) => (
            <li key={option}>
              <button
                type="button"
                aria-pressed={option === month}
                onClick={() => {
                  setMonth(option)
                  setIsChoosing(false)
                }}
                className="-mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center justify-between rounded-2xl px-2 text-left font-semibold transition-colors hover:bg-patina-clara"
              >
                {formatMonth(option)}
                {option === month && <Check aria-hidden="true" size={21} strokeWidth={3} />}
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </section>
  )
}
