/** `plural(1, 'subcategoría')` → `1 subcategoría`; `plural(4, …)` → `4 subcategorías`. */
export function plural(count: number, singular: string): string {
  return `${count} ${singular}${count === 1 ? '' : 's'}`
}
