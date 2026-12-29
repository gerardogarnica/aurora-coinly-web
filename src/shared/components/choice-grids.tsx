import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { COLORS } from '@/shared/constants/colors'
import { ICONS } from '@/shared/constants/icons'
import { toCoinColor } from '@/shared/lib/coin-color'
import { NamedIcon } from './named-icon'

interface GridProps {
  value: string
  onChange: (value: string) => void
}

/** `value` in front when it isn't among the options: it was chosen somewhere else. */
function withCurrent(options: string[], value: string): string[] {
  return options.includes(value) ? options : [value, ...options]
}

export function ColorGrid({ value, onChange }: GridProps) {
  const current = value.toUpperCase()

  return (
    <fieldset>
      <legend className="mb-2 font-bold">Color</legend>
      <div className="grid grid-cols-[repeat(auto-fill,2.75rem)] justify-between gap-2.5">
        {withCurrent(Object.keys(COLORS), current).map((color) => (
          <button
            key={color}
            type="button"
            aria-label={COLORS[color] ?? 'Color actual'}
            aria-pressed={color === current}
            onClick={() => onChange(color)}
            style={{ background: toCoinColor(color) }}
            className="grid size-11 place-items-center rounded-full border-2 border-tinta"
          >
            {color === current && <Check aria-hidden="true" size={22} strokeWidth={3.2} />}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

interface IconGridProps extends GridProps {
  /** The icons in sight. The rest are behind "Ver más iconos". */
  suggested: string[]
}

export function IconGrid({ value, onChange, suggested }: IconGridProps) {
  const [showAll, setShowAll] = useState(false)
  const icons = showAll ? [...new Set([...suggested, ...Object.keys(ICONS)])] : suggested

  return (
    <fieldset>
      <legend className="mb-2 font-bold">Icono</legend>
      <div className="grid grid-cols-[repeat(auto-fill,3rem)] justify-between gap-2">
        {withCurrent(icons, value).map((name) => (
          <button
            key={name}
            type="button"
            aria-label={ICONS[name]?.label ?? 'Icono actual'}
            aria-pressed={name === value}
            onClick={() => onChange(name)}
            className={cn(
              'grid size-12 place-items-center rounded-[27%] border-2 transition-colors',
              name === value ? 'border-tinta bg-tinta text-papel' : 'border-borde hover:border-tinta',
            )}
          >
            <NamedIcon name={name} size={23} />
          </button>
        ))}
      </div>
      {!showAll && (
        <Button className="mt-3" onClick={() => setShowAll(true)}>
          <ChevronDown aria-hidden="true" size={18} />
          Ver más iconos
        </Button>
      )}
    </fieldset>
  )
}
