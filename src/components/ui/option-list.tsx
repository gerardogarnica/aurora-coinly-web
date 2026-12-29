import { useId, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Option<Value extends string> {
  value: Value
  leading: ReactNode
  title: string
  description: string
}

interface OptionListProps<Value extends string> {
  label: string
  options: Option<Value>[]
  value: Value | null
  onChange: (value: Value) => void
  error?: string
}

/** One choice among a few that need a line of explanation. For short ones, `PillGroup`. */
export function OptionList<Value extends string>({ label, options, value, onChange, error }: OptionListProps<Value>) {
  const name = useId()
  const errorId = `${name}-error`

  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="mb-1 font-bold">{label}</legend>
      {error && (
        <p id={errorId} className="mb-1 text-nota font-semibold text-exceso">
          {error}
        </p>
      )}
      {options.map((option) => {
        const isChosen = option.value === value
        return (
          <label
            key={option.value}
            className={cn(
              '-mx-3 flex min-h-14.5 cursor-pointer items-center gap-3 rounded-2xl px-3 py-1.5 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-tinta',
              isChosen ? 'bg-patina-clara' : 'hover:bg-patina-clara/60',
            )}
          >
            <input
              type="radio"
              name={name}
              checked={isChosen}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.leading}
            <span className="min-w-0 flex-1 leading-tight">
              <span className={cn('block', isChosen ? 'font-bold' : 'font-semibold')}>{option.title}</span>
              <span className="text-nota text-tinta-suave">{option.description}</span>
            </span>
            {isChosen && <Check aria-hidden="true" size={22} strokeWidth={3} />}
          </label>
        )
      })}
    </fieldset>
  )
}
