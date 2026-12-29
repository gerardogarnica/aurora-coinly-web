import { Tag, type LucideProps } from 'lucide-react'
import { ICONS } from '@/shared/constants/icons'

/** Falls back to a tag: the API accepts any icon name, also ones this version doesn't know. */
export function NamedIcon({ name, ...props }: LucideProps & { name: string }) {
  const Icon = Object.hasOwn(ICONS, name) ? ICONS[name].icon : Tag
  return <Icon aria-hidden="true" {...props} />
}
