import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface NameFieldProps extends ComponentProps<'input'> {
  /** The coin or the box being named. */
  leading: ReactNode
  error?: string
}

/** The name of something new, written big in the header next to how it will look. */
export function NameField({ leading, error, className, ...props }: NameFieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className="mx-auto mt-2.5 flex max-w-xl items-center gap-4">
      {leading}
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="text-base">
          Nombre
        </label>
        <input
          id={id}
          autoComplete="off"
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'h-11.5 w-full border-b-2 border-tinta bg-transparent text-[1.75rem] font-extrabold tracking-tight focus:border-b-4 focus-visible:outline-none aria-invalid:border-exceso',
            className,
          )}
          {...props}
        />
        {error && (
          <p id={errorId} className="mt-1 text-nota font-semibold text-exceso">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
