import {
  Banknote,
  Briefcase,
  CalendarDays,
  Car,
  CirclePlus,
  CreditCard,
  Ellipsis,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  Plane,
  Plug,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react'

/**
 * The icons a category or an account can have, by the name the API stores. The first group is the
 * API's `StarterCategoryCatalog.cs`; the second, the ones the design uses for accounts.
 */
const ICONS: Record<string, LucideIcon> = {
  briefcase: Briefcase,
  car: Car,
  'circle-plus': CirclePlus,
  ellipsis: Ellipsis,
  'graduation-cap': GraduationCap,
  'heart-pulse': HeartPulse,
  house: House,
  landmark: Landmark,
  plane: Plane,
  plug: Plug,
  'shopping-bag': ShoppingBag,
  'shopping-cart': ShoppingCart,
  smartphone: Smartphone,
  'trending-up': TrendingUp,
  utensils: Utensils,
  wallet: Wallet,

  banknote: Banknote,
  'calendar-days': CalendarDays,
  'credit-card': CreditCard,
  shield: Shield,
}

/** Falls back to a tag: the API accepts any icon name, also ones this version doesn't know. */
export function NamedIcon({ name, ...props }: LucideProps & { name: string }) {
  const Icon = Object.hasOwn(ICONS, name) ? ICONS[name] : Tag
  return <Icon aria-hidden="true" {...props} />
}
