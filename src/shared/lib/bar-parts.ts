/** The widths of an amount bar, in percent: what fits in `max` and what goes over it. */
export function getBarParts(value: number, max: number): { used: number; over: number } {
  if (value <= 0) return { used: 0, over: 0 }
  if (max <= 0) return { used: 0, over: 100 }
  if (value <= max) return { used: (value / max) * 100, over: 0 }

  const used = (max / value) * 100
  return { used, over: 100 - used }
}
