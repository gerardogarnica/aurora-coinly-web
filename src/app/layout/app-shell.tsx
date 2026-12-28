import { Outlet, ScrollRestoration } from 'react-router-dom'
import { useSyncUser } from '@/features/auth/hooks/use-sync-user'
import { DesktopNav } from './desktop-nav'
import { MobileNav } from './mobile-nav'

export function AppShell() {
  useSyncUser()

  return (
    <>
      <DesktopNav />
      {/* The bottom space keeps the last row of a list clear of the floating menu. */}
      <main className="flex-1 pb-32 lg:pb-12">
        <Outlet />
      </main>
      <MobileNav />
      <ScrollRestoration />
    </>
  )
}
