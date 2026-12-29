import { PillGroup } from '@/components/ui/pill-group'

interface CurrencyFieldProps {
  currencies: string[]
  value: string
  onChange: (currency: string) => void
}

/** Only for whoever keeps money in more than one currency. */
export function CurrencyField({ currencies, value, onChange }: CurrencyFieldProps) {
  if (currencies.length < 2) return null
  return (
    <div>
      <h2 aria-hidden="true" className="mb-2 font-bold">
        Moneda
      </h2>
      <PillGroup
        label="Moneda"
        options={currencies.map((currency) => ({ value: currency, label: currency }))}
        value={value}
        onChange={onChange}
      />
    </div>
  )
}
