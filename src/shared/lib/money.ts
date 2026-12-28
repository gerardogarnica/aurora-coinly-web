/** Point for decimals, comma for thousands. The only place to change to make it configurable. */
const formatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  // Keeps the minus of an overdrawn account, but not the one of a rounded "-0.00".
  signDisplay: 'negative',
})

/** `1384.75` → `1,384.75`. In JSX use `Money`, which also knows how income looks. */
export function formatMoney(amount: number): string {
  return formatter.format(amount)
}
