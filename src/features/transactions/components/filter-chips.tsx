import { useState } from 'react'
import { cn } from '@/lib/utils'

const CHIP_CLASS = 'h-11 rounded-full border-2 px-3.75 text-base font-semibold transition-colors'

interface FilterChipsProps<Value extends string> {
  label: string
  options: { value: Value; label: string }[]
  value: Value | null
  /** `null` when the chosen one is tapped again. */
  onChange: (value: Value | null) => void
  /** Adds a first chip for "no filter". */
  allLabel?: string
  /** How many are in sight before "3 más". */
  limit?: number
}

/** A filter with one value at most. */
export function FilterChips<Value extends string>({
  label,
  options,
  value,
  onChange,
  allLabel,
  limit = Infinity,
}: FilterChipsProps<Value>) {
  const [showsAll, setShowsAll] = useState(false)
  if (options.length === 0) return null

  // One more chip takes the same space as "1 más".
  const isCut = !showsAll && options.length > limit + 1 && !options.slice(limit).some((option) => option.value === value)
  const visible = isCut ? options.slice(0, limit) : options

  return (
    <div role="group" aria-label={label}>
      <h3 aria-hidden="true" className="mb-2 font-bold">
        {label}
      </h3>
      <div className="flex flex-wrap gap-2">
        {allLabel && (
          <Chip isChosen={value === null} onClick={() => onChange(null)}>
            {allLabel}
          </Chip>
        )}
        {visible.map((option) => (
          <Chip
            key={option.value}
            isChosen={option.value === value}
            onClick={() => onChange(option.value === value ? null : option.value)}
          >
            {option.label}
          </Chip>
        ))}
        {isCut && (
          <button type="button" onClick={() => setShowsAll(true)} className={cn(CHIP_CLASS, 'border-borde bg-patina-pila hover:border-tinta')}>
            {options.length - limit} más
          </button>
        )}
      </div>
    </div>
  )
}

function Chip({ isChosen, onClick, children }: { isChosen: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={isChosen}
      onClick={onClick}
      className={cn(CHIP_CLASS, isChosen ? 'border-tinta bg-tinta text-papel' : 'border-borde bg-papel hover:border-tinta')}
    >
      {children}
    </button>
  )
}
