import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface CoinStackProps {
  size?: number
  children: ReactNode
  className?: string
}

/** Several categories in one: "4 más", "Ver todas". A coin with another one showing behind. */
export function CoinStack({ size = 44, children, className }: CoinStackProps) {
  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        'grid shrink-0 place-items-center rounded-full border-2 border-tinta bg-patina-pila text-center leading-none shadow-[4px_4px_0_-1px_var(--color-patina-pila),4px_4px_0_1px_var(--color-tinta)]',
        className,
      )}
    >
      {children}
    </span>
  )
}
