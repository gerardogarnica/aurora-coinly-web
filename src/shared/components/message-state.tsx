import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface MessageStateProps {
  title: string
  description?: ReactNode
  /** The way out: retry, create the first one, go home. */
  action?: ReactNode
  /** Announces it at once. For a failure, not for an empty list. */
  isError?: boolean
  className?: string
}

/** What a screen says when it has nothing to show: it is empty, it failed or it isn't ready. */
export function MessageState({ title, description, action, isError = false, className }: MessageStateProps) {
  return (
    <div
      role={isError ? 'alert' : undefined}
      className={cn('contenedor flex max-w-lg flex-col items-center gap-2 py-16 text-center', className)}
    >
      <p className="text-xl font-bold">{title}</p>
      {description && <p className="text-tinta-suave">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
