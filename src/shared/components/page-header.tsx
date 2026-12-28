import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  /** What sits at the right of the title: a create button, the profile link. */
  action?: ReactNode
  /** The main figure of the screen. */
  children?: ReactNode
}

/** The patina band at the top of a screen. On desktop it continues the navigation's band. */
export function PageHeader({ title, action, children }: PageHeaderProps) {
  return (
    <header className="bg-patina">
      <div className="contenedor pt-3 pb-7 lg:pt-6 lg:pb-9">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold lg:text-4xl">{title}</h1>
          {action}
        </div>
        {children}
      </div>
    </header>
  )
}
