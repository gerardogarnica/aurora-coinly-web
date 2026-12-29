import type { ComponentProps } from 'react'

interface SwitchFieldProps extends Omit<ComponentProps<'input'>, 'type'> {
  label: string
  hint: string
}

/** Something that is on or off. Spread react-hook-form's `register(...)` on it. */
export function SwitchField({ label, hint, ...props }: SwitchFieldProps) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center gap-3.5">
      <span className="flex-1 leading-tight">
        <span className="block font-semibold">{label}</span>
        <span className="text-nota text-tinta-suave">{hint}</span>
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" {...props} />
      <span
        aria-hidden="true"
        className="flex h-8.5 w-14 shrink-0 items-center rounded-full border-2 border-tinta bg-papel p-0.75 transition-colors peer-checked:bg-tinta peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-tinta peer-checked:[&>span]:translate-x-5.5 peer-checked:[&>span]:border-oro peer-checked:[&>span]:bg-oro"
      >
        <span className="size-6 rounded-full border-2 border-tinta bg-papel transition-[translate,background-color]" />
      </span>
    </label>
  )
}
