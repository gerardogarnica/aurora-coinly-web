import { Outlet, ScrollRestoration, useMatches } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useSyncUser } from '@/features/auth/hooks/use-sync-user'
import { DesktopNav } from './desktop-nav'
import { MobileNav } from './mobile-nav'
import type { RouteHandle } from './route-handle'
import { useMainFocus } from './use-main-focus'
import { usePageTitle } from './use-page-title'

const MAIN_ID = 'contenido'

export function AppShell() {
  useSyncUser()
  const title = usePageTitle()
  const mainRef = useMainFocus()
  const hideMobileNav = useMatches().some((match) => (match.handle as RouteHandle | undefined)?.hideMobileNav)

  return (
    <>
      <a
        href={`#${MAIN_ID}`}
        onClick={(event) => {
          // Following it would add the anchor to the address, where the filters live.
          event.preventDefault()
          mainRef.current?.focus()
        }}
        className="sr-only z-30 rounded-full bg-tinta px-5 py-3 font-semibold text-papel focus:not-sr-only focus:fixed focus:top-3 focus:left-4"
      >
        Saltar al contenido
      </a>
      <DesktopNav />
      {/* The bottom space keeps the last row of a list clear of the floating menu. */}
      <main
        ref={mainRef}
        id={MAIN_ID}
        tabIndex={-1}
        aria-label={title}
        className={cn('flex-1 outline-none lg:pb-12', hideMobileNav ? 'pb-6' : 'pb-32')}
      >
        <Outlet />
      </main>
      {!hideMobileNav && <MobileNav />}
      <ScrollRestoration />
    </>
  )
}
