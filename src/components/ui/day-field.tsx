import { NumberField } from '@base-ui/react/number-field'
import { Minus, Plus } from 'lucide-react'

interface DayFieldProps {
  label: string
  value: number
  onChange: (day: number) => void
}

const STEP_CLASS =
  'grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-patina-clara disabled:opacity-40'

/** A day of the month. It can be typed too: nobody should tap "+" nineteen times. */
export function DayField({ label, value, onChange }: DayFieldProps) {
  return (
    <NumberField.Root
      value={value}
      min={1}
      max={31}
      // Emptied while typing: the last day stays until there is another one.
      onValueChange={(day) => day !== null && onChange(day)}
      className="min-w-0 flex-1 rounded-[1.375rem] border-2 border-borde px-1 pt-2.5 pb-2 text-center transition-colors has-[input:focus-visible]:border-tinta"
    >
      <div aria-hidden="true" className="font-semibold">
        {label}
      </div>
      <NumberField.Group className="flex items-center justify-between">
        <NumberField.Decrement aria-label={`${label}: un día antes`} className={STEP_CLASS}>
          <Minus aria-hidden="true" size={21} strokeWidth={2.6} />
        </NumberField.Decrement>
        <NumberField.Input
          aria-label={`Día de ${label.toLowerCase()}`}
          className="w-full min-w-0 bg-transparent text-center text-[2.375rem] leading-none font-extrabold tracking-tight focus-visible:outline-none max-[359px]:text-[1.625rem]"
        />
        <NumberField.Increment aria-label={`${label}: un día después`} className={STEP_CLASS}>
          <Plus aria-hidden="true" size={21} strokeWidth={2.6} />
        </NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  )
}
