import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '@/components/ui/icon-button'
import { Sheet } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { formatMonthName } from '@/shared/lib/dates'

interface MonthSheetProps {
  open: boolean
  onClose: () => void
  /** `2026-12`. */
  value: string
  onChange: (month: string) => void
}

/** Any month, past or future, a year at a time. */
export function MonthSheet({ open, onClose, value, onChange }: MonthSheetProps) {
  return (
    <Sheet title="Ver otro mes" open={open} onClose={onClose}>
      <YearGrid value={value} onChange={onChange} />
    </Sheet>
  )
}

/** Apart, so each opening starts at the year of the current month. */
function YearGrid({ value, onChange }: Pick<MonthSheetProps, 'value' | 'onChange'>) {
  const [year, setYear] = useState(() => Number(value.slice(0, 4)))

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <IconButton icon={ChevronLeft} label="Año anterior" className="-ml-2.5" onClick={() => setYear(year - 1)} />
        <span aria-live="polite" className="text-lg font-bold">
          {year}
        </span>
        <IconButton icon={ChevronRight} label="Año siguiente" className="-mr-2.5" onClick={() => setYear(year + 1)} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 12 }, (_, index) => {
          const month = `${year}-${String(index + 1).padStart(2, '0')}`
          const isChosen = month === value
          return (
            <button
              key={month}
              type="button"
              aria-pressed={isChosen}
              onClick={() => onChange(month)}
              className={cn(
                'h-12 rounded-full border-2 text-base font-semibold transition-colors',
                isChosen ? 'border-tinta bg-tinta text-papel' : 'border-borde hover:border-tinta',
              )}
            >
              {formatMonthName(month)}
            </button>
          )
        })}
      </div>
    </>
  )
}
