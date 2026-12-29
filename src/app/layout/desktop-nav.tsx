import { Plus } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'
import { CATEGORIES_PATH, NAV_ITEMS, REGISTER_PATH } from './nav-items'
import { ProfileLink } from './profile-link'
import { HOME_PATH } from '@/shared/lib/return-to'

const LINKS = [...NAV_ITEMS, { label: 'Categorías', to: CATEGORIES_PATH }]

export function DesktopNav() {
  return (
    <header className="hidden bg-patina lg:block">
      <div className="contenedor flex items-center gap-7 pt-4.5">
        <Link to={HOME_PATH} className="text-2xl font-extrabold">
          Coinly
        </Link>
        <nav aria-label="Principal" className="flex flex-1 gap-1">
          {LINKS.map(({ label, to }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-4 py-2.75 font-semibold transition-colors',
                  isActive ? 'bg-tinta text-papel' : 'hover:bg-papel/45',
                )
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <Link to={REGISTER_PATH} className={buttonVariants({ variant: 'principal', size: 'lg' })}>
          <Plus aria-hidden="true" size={19} strokeWidth={2.6} />
          Registrar
        </Link>
        <ProfileLink className="-ml-3" />
      </div>
    </header>
  )
}
