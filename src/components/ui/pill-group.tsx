import { cn } from '@/lib/utils'

interface PillGroupProps<Value extends string> {
  /** What is being chosen, for screen readers. */
  label: string
  options: { value: Value; label: string }[]
  value: Value
  onChange: (value: Value) => void
  /** `ink` outlines the options at rest too: for pills over the patina band. */
  outline?: 'soft' | 'ink'
  size?: 'sm' | 'md'
  className?: string
}

/** A few options, all in sight, one chosen. */
export function PillGroup<Value extends string>({
  label,
  options,
  value,
  onChange,
  outline = 'soft',
  size = 'md',
  className,
}: PillGroupProps<Value>) {
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap gap-1.5', className)}>
      {options.map((option) => {
        const isChosen = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isChosen}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex-1 rounded-full border-2 px-2 font-semibold lg:px-4 whitespace-nowrap transition-colors',
              size === 'md' ? 'h-12' : 'h-11 text-base',
              isChosen ? 'border-tinta bg-tinta text-papel' : 'border-borde bg-papel hover:border-tinta',
              !isChosen && outline === 'ink' && 'border-tinta hover:bg-patina-clara',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
