import { useState, type ReactNode } from 'react'
import { ChevronRight, Search } from 'lucide-react'
import { PageHeader } from '@/shared/components/page-header'
import { matchesSearch } from '@/shared/lib/search'

export interface Choice {
  id: string
  name: string
  description: string
  leading: ReactNode
  /** Also found by this: the category of an expense. */
  group: string
}

interface ChoiceStepProps {
  title: string
  closeTo: string
  searchLabel: string
  choices: Choice[]
  onChoose: (id: string) => void
  /** When there is nothing to choose. */
  empty: ReactNode
}

/** The first step of something new in the plan: for which expense or which account it is. */
export function ChoiceStep({ title, closeTo, searchLabel, choices, onChoose, empty }: ChoiceStepProps) {
  const [search, setSearch] = useState('')
  const found = choices.filter(({ name, group }) => matchesSearch(search, name) || matchesSearch(search, group))
  const canSearch = choices.length > 8

  return (
    <>
      <PageHeader
        title={title}
        back={{ to: closeTo, label: 'Cerrar', close: true }}
        tabs={
          canSearch && (
            <div className="relative w-full max-w-xl">
              <Search aria-hidden="true" size={22} strokeWidth={2.3} className="absolute top-3.75 left-4.5" />
              <input
                type="search"
                aria-label={searchLabel}
                placeholder={searchLabel}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-13 w-full rounded-full border-2 border-tinta bg-papel pr-4.5 pl-12.5"
              />
            </div>
          )
        }
      />
      {choices.length === 0 ? (
        empty
      ) : (
        <div className="contenedor pt-3">
          <ul className="mx-auto max-w-xl">
            {found.map(({ id, name, description, leading }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onChoose(id)}
                  className="-mx-3 flex min-h-14.5 w-[calc(100%+1.5rem)] items-center gap-3 rounded-2xl px-3 text-left transition-colors hover:bg-patina-clara/60"
                >
                  {leading}
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block font-semibold">{name}</span>{' '}
                    <span className="text-nota text-tinta-suave">{description}</span>
                  </span>
                  <ChevronRight aria-hidden="true" size={20} strokeWidth={2.4} className="shrink-0" />
                </button>
              </li>
            ))}
          </ul>
          {found.length === 0 && (
            <p role="status" className="py-6 text-center text-tinta-suave">
              No encontramos nada con ese nombre.
            </p>
          )}
        </div>
      )}
    </>
  )
}
