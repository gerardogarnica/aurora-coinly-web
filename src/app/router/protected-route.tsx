import { Navigate, useLocation } from 'react-router-dom'
import { AppShell } from '@/app/layout/app-shell'
import { useAuthStore } from '@/app/store/auth.store'
import { buildLoginPath } from '@/shared/lib/return-to'

export function ProtectedRoute() {
  const hasSession = useAuthStore((state) => state.user !== null)
  const { pathname, search, hash } = useLocation()

  // Keeps the address, so signing in brings the person back to it.
  if (!hasSession) return <Navigate to={buildLoginPath(`${pathname}${search}${hash}`)} replace />
  return <AppShell />
}
