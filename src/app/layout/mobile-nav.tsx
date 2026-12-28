import { Plus } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { NAV_ITEMS, REGISTER_PATH } from './nav-items'

const [home, transactions, plan, accounts] = NAV_ITEMS

/** The dark pill at the bottom, with the gold coin that records an expense in its center. */
export function MobileNav() {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-4 bottom-[max(1.125rem,env(safe-area-inset-bottom))] z-10 mx-auto grid h-16 max-w-md grid-cols-5 items-center justify-items-center rounded-full bg-tinta lg:hidden"
    >
      <MobileNavLink {...home} />
      <MobileNavLink {...transactions} />
      <Link
        to={REGISTER_PATH}
        aria-label="Registrar un movimiento"
        className="-mt-6 grid size-17 place-items-center rounded-full border-3 border-tinta bg-oro shadow-[inset_0_0_0_5px_var(--color-oro),inset_0_0_0_6.5px_rgb(12_43_44/0.45)]"
      >
        <Plus aria-hidden="true" size={28} strokeWidth={2.8} />
      </Link>
      <MobileNavLink {...plan} />
      <MobileNavLink {...accounts} />
    </nav>
  )
}

function MobileNavLink({ label, to, icon: Icon }: (typeof NAV_ITEMS)[number]) {
  return (
    <NavLink
      to={to}
      aria-label={label}
      className={({ isActive }) =>
        cn(
          'grid size-12 place-items-center rounded-full transition-colors focus-visible:outline-oro',
          isActive ? 'bg-papel text-tinta' : 'text-papel hover:bg-papel/15',
        )
      }
    >
      <Icon aria-hidden="true" size={23} />
    </NavLink>
  )
}
