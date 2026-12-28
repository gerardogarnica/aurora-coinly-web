import { cn } from '@/lib/utils'
import { STATUS_LABEL } from '../lib/describe'
import type { TransactionStatus } from '../services/transactions.service'

const STATUSES: TransactionStatus[] = ['Planned', 'Pending', 'Paid']

interface StatusFilterProps {
  value: TransactionStatus | null
  onChange: (status: TransactionStatus | null) => void
}

/** The three faces of the coin. Tapping the chosen one again shows everything. */
export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <div role="group" aria-label="Estado" className="@container flex w-full gap-1.5">
      {STATUSES.map((status) => {
        const isChosen = status === value
        return (
          <button
            key={status}
            type="button"
            aria-pressed={isChosen}
            onClick={() => onChange(isChosen ? null : status)}
            className={cn(
              'flex h-13 flex-1 items-center justify-center gap-1.75 rounded-full border-2 border-tinta px-1.5 text-[0.9375rem] font-semibold whitespace-nowrap transition-colors max-[359px]:gap-1 max-[359px]:text-nota lg:h-11.5 lg:px-4 lg:text-base',
              isChosen ? 'bg-tinta text-papel' : 'bg-papel hover:bg-patina-clara',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                // With enlarged text, the words need its space.
                'size-4 shrink-0 rounded-full border-[1.8px] border-current @max-[17rem]:hidden',
                status === 'Planned' && 'border-dashed',
                status === 'Pending' && 'bg-linear-to-t from-current from-50% to-transparent to-50%',
                status === 'Paid' && 'bg-current',
              )}
            />
            {STATUS_LABEL[status]}
          </button>
        )
      })}
    </div>
  )
}
