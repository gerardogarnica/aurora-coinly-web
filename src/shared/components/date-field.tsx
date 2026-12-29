import { CalendarDays } from 'lucide-react'
import { formatDay, formatShortDay, today } from '@/shared/lib/dates'

interface DateFieldProps {
  label: string
  value: string
  onChange: (day: string) => void
  min?: string
  max?: string
  /** `28 dic`: for half the width of a phone. */
  short?: boolean
}

/** A pill with the date in words. The device's own picker opens over it. */
export function DateField({ label, value, onChange, min, max, short = false }: DateFieldProps) {
  return (
    <div className="relative flex h-12.5 items-center justify-center gap-2 rounded-full border-2 border-borde font-semibold transition-colors hover:border-tinta has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-tinta">
      <CalendarDays aria-hidden="true" size={18} />
      <span aria-hidden="true">
        {value === today() && 'Hoy, '}
        {short ? formatShortDay(value) : formatDay(value)}
      </span>
      <input
        type="date"
        aria-label={label}
        value={value}
        min={min}
        max={max}
        required
        // An emptied date isn't a day: the last one stays.
        onChange={(event) => event.target.value && onChange(event.target.value)}
        onClick={(event) => event.currentTarget.showPicker?.()}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </div>
  )
}
