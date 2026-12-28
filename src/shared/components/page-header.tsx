import type { ReactNode } from 'react'
import { ArrowLeft, X } from 'lucide-react'
import { IconLink } from '@/components/ui/icon-button'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  title: ReactNode
  /** Where the arrow goes. `close` shows a cross instead: leaving drops what was typed. */
  back?: { to: string; label: string; close?: boolean }
  /** What sits at the right of the title: a create button, the profile link. */
  action?: ReactNode
  /** Pills that straddle the lower edge of the band on a phone and join the title on a desktop. */
  tabs?: ReactNode
  /** The main figure of the screen. */
  children?: ReactNode
  className?: string
}

/** The patina band at the top of a screen. On desktop it continues the navigation's band. */
export function PageHeader({ title, back, action, tabs, children, className }: PageHeaderProps) {
  return (
    <header className={cn('relative bg-patina', tabs && 'mb-6.5 lg:mb-0', className)}>
      <div className={cn('contenedor pt-3 lg:pt-6 lg:pb-8', tabs ? 'pb-10' : 'pb-7')}>
        <div className="flex min-h-11 items-center gap-1 lg:gap-6">
          {back && (
            <IconLink
              to={back.to}
              icon={back.close ? X : ArrowLeft}
              label={back.label}
              className={cn('-ml-3', !back.close && 'lg:hidden')}
            />
          )}
          <h1 className={cn('min-w-0 flex-1 text-2xl font-extrabold lg:text-4xl', tabs && 'lg:flex-none')}>{title}</h1>
          {tabs && (
            <div className="absolute inset-x-4 bottom-0 translate-y-1/2 lg:static lg:flex lg:flex-1 lg:translate-y-0">
              {tabs}
            </div>
          )}
          {action}
        </div>
        {children}
      </div>
    </header>
  )
}
