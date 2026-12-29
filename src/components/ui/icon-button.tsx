import type { ComponentProps } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

const CLASS_NAME =
  'grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-tinta/10 disabled:opacity-55'

interface IconProps {
  icon: LucideIcon
  /** What it does, for screen readers and as a tooltip. */
  label: string
}

export function IconButton({ icon: Icon, label, className, ...props }: IconProps & ComponentProps<'button'>) {
  return (
    <button type="button" aria-label={label} title={label} className={cn(CLASS_NAME, className)} {...props}>
      <Icon aria-hidden="true" size={24} strokeWidth={2.3} />
    </button>
  )
}

export function IconLink({ icon: Icon, label, className, ...props }: IconProps & ComponentProps<typeof Link>) {
  return (
    <Link aria-label={label} title={label} className={cn(CLASS_NAME, className)} {...props}>
      <Icon aria-hidden="true" size={24} strokeWidth={2.3} />
    </Link>
  )
}
