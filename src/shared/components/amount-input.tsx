import { useId } from 'react'
import { currencySymbol, formatMoney, parseMoney } from '@/shared/lib/money'

interface AmountInputProps {
  label: string
  currency: string
  /** What was typed. `parseMoney` turns it into an amount. */
  value: string
  onChange: (text: string) => void
  placeholder?: string
  /** Shown before the symbol, for an overdrawn balance. */
  negative?: boolean
  /** On by default: it is what the screen asks first. */
  autoFocus?: boolean
  /** The id of the text that says what is wrong with it. */
  problemId?: string
}

/** The amount a screen is about, as its main figure. */
export function AmountInput({
  label,
  currency,
  value,
  onChange,
  placeholder = '0.00',
  negative = false,
  autoFocus = true,
  problemId,
}: AmountInputProps) {
  const id = useId()

  return (
    <>
      <label htmlFor={id} className="mt-4 block text-center font-medium">
        {label}
      </label>
      <div className="flex justify-center text-[clamp(3rem,17vw,5rem)] leading-none font-extrabold tracking-tighter">
        <span aria-hidden="true">
          {negative && '−'}
          {currencySymbol(currency)}
        </span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => {
            const amount = parseMoney(value)
            if (amount !== null) onChange(formatMoney(amount))
          }}
          aria-invalid={!!problemId}
          aria-describedby={problemId}
          className="field-sizing-content max-w-full min-w-[2ch] bg-transparent placeholder:opacity-50 focus-visible:outline-none"
        />
      </div>
    </>
  )
}
