import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { IconLink } from '@/components/ui/icon-button'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { MessageState } from '@/shared/components/message-state'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'
import { formatMonth } from '@/shared/lib/dates'
import { describeTotals, sumByCurrency } from '@/shared/lib/sum-by-currency'
import { useOriginState } from '@/shared/lib/use-origin'
import { newContributionPath, planPath } from '../constants/paths'
import { useContributions } from '../hooks/use-plan'
import { usePlanMonth } from '../hooks/use-plan-month'
import type { Contribution } from '../services/plan.service'
import { SavingsList } from './savings-list'

const totalOf = (contributions: Contribution[], field: 'amount' | 'contributed') =>
  describeTotals(sumByCurrency(contributions.map((item) => ({ currency: item.currency, amount: item[field] }))))

/** What goes into the savings each month and whether it is there yet. */
export function SavingsPage() {
  const month = usePlanMonth()
  const origin = useOriginState()
  const query = useContributions(month)
  const contributions = query.data

  return (
    <>
      <PageHeader
        title="Ahorro del mes"
        back={{ to: planPath(month), label: 'Volver al plan' }}
        action={
          <IconLink
            to={newContributionPath(month)}
            state={origin}
            icon={Plus}
            label="Agregar aporte"
            className="-mr-2.5"
          />
        }
      />
      <div className="contenedor">
        <div className="mx-auto max-w-xl pt-4 lg:pt-6">
          {query.isError && !contributions && <QueryError title="No pudimos cargar tus aportes" query={query} />}
          {query.isPending && <ListSkeleton rows={3} />}
          {contributions?.length === 0 && (
            <MessageState
              title="Aún no planificas tu ahorro"
              description="Di cuánto quieres apartar cada mes en una cuenta de ahorro y Coinly te dirá si ya está."
              action={
                <Link to={newContributionPath(month)} state={origin} className={buttonVariants({ variant: 'principal' })}>
                  Agregar aporte
                </Link>
              }
            />
          )}
          {contributions && contributions.length > 0 && (
            <>
              <p className="mb-1.5 flex justify-between gap-3 text-base">
                <span className="text-tinta-suave">{formatMonth(month)}</span>
                <span>
                  <strong>{totalOf(contributions, 'contributed')}</strong> de {totalOf(contributions, 'amount')}
                </span>
              </p>
              <SavingsList contributions={contributions} month={month} />
            </>
          )}
        </div>
      </div>
    </>
  )
}
