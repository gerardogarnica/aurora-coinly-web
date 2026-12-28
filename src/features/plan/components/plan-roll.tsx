import { cn } from '@/lib/utils'
import { formatMoney } from '@/shared/lib/money'
import type { PlanPart } from '../lib/parts'

interface PlanRollProps {
  parts: PlanPart[]
  /** Null without an expected income. Below zero there is nothing left to draw. */
  available: number | null
}

/**
 * The income of the month as a roll of coins, split between what the plan does with it. On a desktop
 * each piece carries its figure, so a small one is as wide as its text; on a phone the rows below say it.
 */
export function PlanRoll({ parts, available }: PlanRollProps) {
  const shares = [
    ...parts,
    { id: 'libre', label: 'Libre', planned: Math.max(available ?? 0, 0), color: 'var(--color-papel)' },
  ].filter((share) => share.planned > 0)

  return (
    <ul className="flex" aria-label="Reparto del plan">
      {shares.map(({ id, label, planned, color }, index) => (
        <li key={id} style={{ flexGrow: planned }} className="min-w-0.5 basis-0 lg:min-w-fit">
          <span
            aria-hidden="true"
            style={{ background: color }}
            className={cn(
              'block h-11.5 border-y-2 border-r-2 border-tinta lg:h-10',
              index === 0 && 'rounded-l-xl border-l-2',
              index === shares.length - 1 && 'rounded-r-xl',
            )}
          />
          <span className="mt-2 hidden pr-3 text-nota whitespace-nowrap lg:block">
            <span className="block">{label}</span> <strong>{formatMoney(planned)}</strong>
          </span>
        </li>
      ))}
    </ul>
  )
}
