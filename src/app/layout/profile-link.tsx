import { Link } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth.store'
import { cn } from '@/lib/utils'
import { PROFILE_PATH } from './nav-items'

export function ProfileLink({ className }: { className?: string }) {
  const initials = useAuthStore((state) => state.user?.initials)

  return (
    <Link
      to={PROFILE_PATH}
      aria-label={`Tu perfil, ${initials ?? ''}`}
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full border-2 border-tinta bg-papel text-nota font-bold transition-colors hover:bg-patina-clara',
        className,
      )}
    >
      {initials}
    </Link>
  )
}
