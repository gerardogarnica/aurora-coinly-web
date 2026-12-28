import { Outlet, ScrollRestoration, useMatches } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useSyncUser } from '@/features/auth/hooks/use-sync-user'
import { DesktopNav } from './desktop-nav'
import { MobileNav } from './mobile-nav'
import type { RouteHandle } from './route-handle'

export function AppShell() {
  useSyncUser()
  const hideMobileNav = useMatches().some((match) => (match.handle as RouteHandle | undefined)?.hideMobileNav)

  return (
    <>
      <DesktopNav />
      {/* The bottom space keeps the last row of a list clear of the floating menu. */}
      <main className={cn('flex-1 lg:pb-12', hideMobileNav ? 'pb-6' : 'pb-32')}>
        <Outlet />
      </main>
      {!hideMobileNav && <MobileNav />}
      <ScrollRestoration />
    </>
  )
}
