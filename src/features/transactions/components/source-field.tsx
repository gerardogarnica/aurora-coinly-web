import { useState, type ReactNode } from 'react'
import { Check, ChevronDown, CreditCard, Landmark } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { Box } from '@/shared/components/box'
import { cn } from '@/lib/utils'

export interface Source {
  id: string
  name: string
  /** Where its money comes from, or its balance. */
  description: string
  icon: string
  color: string
}

interface SourceFieldProps {
  /** `¿Con qué pagaste?` */
  question: string
  kind: 'method' | 'wallet'
  sources: Source[]
  chosen: Source | null
  /** What it says with nothing chosen. Given, "nothing" is one of the options. */
  laterLabel?: string
  onChange: (id: string | null) => void
}

/** A pill with the payment method or the account, which opens the others. */
export function SourceField({ question, kind, sources, chosen, laterLabel, onChange }: SourceFieldProps) {
  const [isChoosing, setIsChoosing] = useState(false)
  const Icon = kind === 'method' ? CreditCard : Landmark
  const choose = (id: string | null) => {
    onChange(id)
    setIsChoosing(false)
  }

  return (
    <>
      <Button className="h-12.5 min-w-0 px-3" onClick={() => setIsChoosing(true)}>
        {/* Without one there is no icon: "Elegir al recibir" needs the room. */}
        {chosen && <Icon aria-hidden="true" size={18} className="shrink-0" />}
        <span className="sr-only">{question}</span>
        <span className="truncate">{chosen?.name ?? laterLabel ?? 'Elegir'}</span>
        <ChevronDown aria-hidden="true" size={16} className="shrink-0 max-[359px]:hidden" />
      </Button>
      <Sheet title={question} open={isChoosing} onClose={() => setIsChoosing(false)}>
        {laterLabel && (
          <SourceOption isChosen={!chosen} onClick={() => choose(null)}>
            <span className="font-semibold">{laterLabel}</span>
          </SourceOption>
        )}
        {sources.map((source) => (
          <SourceOption key={source.id} isChosen={source.id === chosen?.id} onClick={() => choose(source.id)}>
            <Box icon={source.icon} color={source.color} />
            <span className="min-w-0 leading-tight">
              <span className="block font-semibold">{source.name}</span>
              <span className="text-nota text-tinta-suave">{source.description}</span>
            </span>
          </SourceOption>
        ))}
      </Sheet>
    </>
  )
}

function SourceOption({ isChosen, onClick, children }: { isChosen: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={isChosen}
      onClick={onClick}
      className={cn(
        '-mx-2 flex min-h-14.5 w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 text-left transition-colors hover:bg-patina-clara',
        isChosen && 'bg-patina-clara',
      )}
    >
      {children}
      {isChosen && <Check aria-hidden="true" size={21} strokeWidth={3} className="ml-auto shrink-0" />}
    </button>
  )
}
