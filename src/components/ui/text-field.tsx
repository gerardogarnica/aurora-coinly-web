import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface TextFieldProps extends ComponentProps<'input'> {
  label: string
  error?: string
  /** A control inside the field, at its right end. */
  action?: ReactNode
}

/** A labeled input with its error. Spread react-hook-form's `register(...)` on it. */
export function TextField({ label, error, action, className, ...props }: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'h-13 w-full rounded-full border-2 border-borde bg-papel px-5 transition-colors hover:border-tinta-suave aria-invalid:border-exceso',
            action && 'pr-14',
            className,
          )}
          {...props}
        />
        {action && <div className="absolute inset-y-0 right-1.5 grid place-items-center">{action}</div>}
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-nota font-semibold text-exceso">
          {error}
        </p>
      )}
    </div>
  )
}
