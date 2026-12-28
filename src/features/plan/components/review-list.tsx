import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'
import { Box } from '@/shared/components/box'
import { Coin } from '@/shared/components/coin'
import { useOriginState } from '@/shared/lib/use-origin'
import type { ReviewItem } from '../lib/review'

export function ReviewList({ items }: { items: ReviewItem[] }) {
  const origin = useOriginState()

  return (
    <ul>
      {items.map(({ id, name, detail, kind, icon, color, action }) => {
        const Shape = kind === 'saving' ? Box : Coin
        return (
          <li key={`${kind}-${id}`} className="flex min-h-14 items-center gap-3">
            <Shape icon={icon} color={color} className="size-10.5" />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block font-semibold">{name}</span>{' '}
              <span className={cn('text-nota', kind === 'over' ? 'font-bold text-exceso' : 'text-tinta-suave')}>
                {detail}
              </span>
            </span>
            <Link
              to={action.to}
              state={origin}
              aria-label={`${action.label} ${name}`}
              className={buttonVariants({ variant: kind === 'saving' ? 'principal' : 'secundario' })}
            >
              {action.label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
