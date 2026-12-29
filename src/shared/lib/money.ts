/** Point for decimals, comma for thousands. The only place to change to make it configurable. */
const formatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  // Keeps the minus of an overdrawn account, but not the one of a rounded "-0.00".
  signDisplay: 'negative',
})

/** `1384.75` → `1,384.75`. In JSX use `Money`, which also knows how income looks. */
export function formatMoney(amount: number): string {
  // A real minus: as wide as the plus, where a hyphen gets lost.
  return formatter.format(amount).replace('-', '−')
}

/**
 * The amount someone typed, or `null` if it isn't one. Phone keyboards in Spanish offer a comma as
 * the decimal key, so a comma with one or two digits after it is a decimal: `12,5` is 12.5 and
 * `1,250` is 1250.
 */
export function parseMoney(text: string): number | null {
  const clean = text.replace(/[\s$]/g, '')
  const normalized = /^\d+,\d{1,2}$/.test(clean) ? clean.replace(',', '.') : clean
  if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d{0,2})?$/.test(normalized) || !/\d/.test(normalized)) return null
  return Number(normalized.replaceAll(',', ''))
}

/** The API only takes dollars and euros. */
export function currencySymbol(currency: string): string {
  return currency === 'EUR' ? '€' : '$'
}
