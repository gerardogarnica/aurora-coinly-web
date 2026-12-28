import { cn } from '@/lib/utils'
import { formatShortDay } from '@/shared/lib/dates'
import { placeDays, type Statement } from '../lib/billing-cycle'

interface BillingTimelineProps {
  statements: [Statement, Statement]
  today: string
}

/** When a credit method closes and gets paid. Decorative: the same dates go in text next to it. */
export function BillingTimeline({ statements: [closed, open], today }: BillingTimelineProps) {
  const marks = [
    { day: closed.cutoff, label: 'Corte' },
    { day: closed.payment, label: 'Pago' },
    { day: open.cutoff, label: 'Corte' },
    { day: open.payment, label: 'Pago' },
    { day: today, label: 'Hoy' },
  ]
  const places = placeDays(marks.map((mark) => mark.day))

  return (
    <div aria-hidden="true" className="mt-3.5 px-6">
      <div className="relative h-16.5 text-[0.8125rem] leading-tight">
        <div className="absolute -inset-x-5 top-6 h-1 rounded-full bg-borde" />
        {marks.map(({ day, label }, index) => {
          const isToday = label === 'Hoy'
          return (
            <div
              key={index}
              style={{ left: `${places[index]}%` }}
              className="absolute flex -translate-x-1/2 flex-col items-center whitespace-nowrap"
            >
              <span className="h-4.25 font-semibold">{!isToday && label}</span>
              <span className="grid h-4.5 place-items-center">
                <span
                  className={cn(
                    isToday && 'h-5.5 w-1 rounded-full bg-tinta',
                    label === 'Corte' && 'size-3 rounded-full border-2 border-tinta bg-papel',
                    label === 'Pago' && 'size-4.5 rounded-full bg-tinta',
                  )}
                />
              </span>
              <span className={cn('mt-0.5', isToday && 'font-bold')}>{isToday ? label : formatShortDay(day)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
