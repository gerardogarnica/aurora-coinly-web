import { ChevronRight, LogOut, Shapes } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CATEGORIES_PATH } from '@/app/layout/nav-items'
import { useAuthStore } from '@/app/store/auth.store'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/shared/components/page-header'

/** For now, only what the shell needs: who you are, the way to Categories and signing out. */
export function ProfilePage() {
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)

  return (
    <>
      <PageHeader title={user?.fullName ?? ''}>
        <p className="font-medium break-all">{user?.email}</p>
      </PageHeader>
      <div className="contenedor pt-4">
        <Link
          to={CATEGORIES_PATH}
          className="flex min-h-14 items-center gap-3 border-b-2 border-patina-clara font-semibold lg:hidden"
        >
          <Shapes aria-hidden="true" size={22} />
          <span className="flex-1">Categorías</span>
          <ChevronRight aria-hidden="true" size={20} />
        </Link>
        <Button onClick={logout} className="mt-6">
          <LogOut aria-hidden="true" size={18} />
          Cerrar sesión
        </Button>
      </div>
    </>
  )
}
