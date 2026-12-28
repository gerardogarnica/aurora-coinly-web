import type { ComponentProps } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Coin } from '@/shared/components/coin'
import { useOriginState } from '@/shared/lib/use-origin'
import { SpendingBar } from './spending-bar'

export interface BudgetItem extends Omit<ComponentProps<typeof SpendingBar>, 'title'> {
  id: string
  name: string
  icon: string
  to: string
}

interface BudgetListProps {
  label: string
  /** Each group is a category. On a phone, only its first row has the coin. */
  groups: { id: string; items: BudgetItem[] }[]
}

export function BudgetList({ label, groups }: BudgetListProps) {
  const origin = useOriginState()

  return (
    <ul aria-label={label}>
      {groups.map(({ id, items }) => (
        <li key={id} className="border-t-2 border-patina-clara py-1.5 first:border-t-0 lg:border-t-0 lg:py-0">
          <ul>
            {items.map(({ id, name, icon, to, ...bar }, index) => (
              <li key={id}>
                <Link
                  to={to}
                  state={origin}
                  className="-mx-3 flex gap-3 rounded-2xl px-3 py-1.75 transition-colors hover:bg-patina-clara/60"
                >
                  <Coin icon={icon} color={bar.color} className={cn('mt-0.5 size-10', index > 0 && 'max-lg:invisible')} />
                  <span className="min-w-0 flex-1">
                    <SpendingBar title={name} {...bar} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}
