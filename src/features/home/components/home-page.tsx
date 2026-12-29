import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { REGISTER_PATH } from '@/app/layout/nav-items'
import { ProfileLink } from '@/app/layout/profile-link'
import { buttonVariants } from '@/components/ui/button-variants'
import { useMonthTransactions, usePendingTransactions, useUpcomingPlans } from '@/features/transactions/hooks/use-transactions'
import type { Transaction } from '@/features/transactions/services/transactions.service'
import { WalletRow } from '@/features/wallets/components/wallet-row'
import { NEW_WALLET_PATH, walletPath } from '@/features/wallets/constants/paths'
import { useWallets } from '@/features/wallets/hooks/use-wallets'
import { getTotals } from '@/features/wallets/lib/totals'
import type { Wallet } from '@/features/wallets/services/wallets.service'
import { cn } from '@/lib/utils'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { MessageState } from '@/shared/components/message-state'
import { Money } from '@/shared/components/money'
import { QueryError } from '@/shared/components/query-error'
import { formatMonthName, today, toMonth } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { describeTotals } from '@/shared/lib/sum-by-currency'
import { describeDebt, getAvailable } from '../lib/available'
import { getSpending } from '../lib/spending'
import { getUpcoming } from '../lib/upcoming'
import { SpendingCoins } from './spending-coins'
import { UpcomingList } from './upcoming-list'

/** How much is left, where it went and what comes next. */
export function HomePage() {
  const walletsQuery = useWallets()
  const pendingQuery = usePendingTransactions()
  const monthQuery = useMonthTransactions(toMonth(today()))
  const plansQuery = useUpcomingPlans()

  // With one of them missing, the figures would be wrong without looking wrong.
  const failed = [walletsQuery, pendingQuery, monthQuery, plansQuery].find((query) => query.isError && !query.data)
  const isReady = walletsQuery.data && pendingQuery.data && monthQuery.data && plansQuery.data
  const wallets = walletsQuery.data?.filter((wallet) => !wallet.isArchived) ?? []

  return (
    <>
      <header className="bg-patina">
        <div className="contenedor pt-4 pb-6 lg:pt-5.5 lg:pb-8.5">
          <div className="flex items-center justify-between lg:hidden">
            <span className="text-[1.375rem] font-extrabold">Coinly</span>
            <ProfileLink />
          </div>
          {isReady && wallets.length > 0 ? (
            <Balance wallets={wallets} pending={pendingQuery.data} />
          ) : (
            <div className={cn(!isReady && !failed && 'min-h-32')}>
              <h1 className="mt-3.5 text-xl font-semibold lg:mt-0 lg:text-[1.375rem]">Inicio</h1>
            </div>
          )}
        </div>
      </header>

      {failed && <QueryError title="No pudimos cargar tu inicio" query={failed} />}
      {!failed && !isReady && (
        <div className="contenedor pt-5">
          <ListSkeleton />
        </div>
      )}
      {isReady && wallets.length === 0 && (
        <MessageState
          title="Empieza por tu primera cuenta"
          description="Con lo que hay en ella, Coinly te dirá cuánto te queda para gastar."
          action={
            <Link to={NEW_WALLET_PATH} className={buttonVariants({ variant: 'principal', size: 'lg' })}>
              Crear cuenta
            </Link>
          }
        />
      )}
      {isReady && wallets.length > 0 && (
        <div className="contenedor grid gap-3.5 pt-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-11 lg:pt-7">
          <SpendingSection
            transactions={monthQuery.data}
            currency={getAvailable(wallets, pendingQuery.data)[0].currency}
          />
          <UpcomingSection plans={plansQuery.data} pending={pendingQuery.data} />
          <div className="hidden min-w-0 lg:block">
            <WalletsSection title="Tus cuentas" wallets={wallets.filter((wallet) => wallet.type === 'Daily')} />
            <WalletsSection
              title="Tus ahorros"
              wallets={wallets.filter((wallet) => wallet.type === 'Savings')}
              className="not-first:mt-4.5 not-first:border-t-2 not-first:border-patina-clara not-first:pt-4.5"
            />
          </div>
        </div>
      )}
    </>
  )
}

function Balance({ wallets, pending }: { wallets: Wallet[]; pending: Transaction[] }) {
  const [main, ...others] = getAvailable(wallets, pending)
  const debt = describeDebt(pending.filter((transaction) => transaction.currency === main.currency))
  const isShort = main.left < 0
  const figures = [
    { label: 'Tienes para el día a día', value: formatMoney(main.has) },
    ...(main.owes > 0 ? [{ label: `Debes ${debt}`, value: formatMoney(main.owes) }] : []),
    { label: 'Has ahorrado', value: describeTotals(getTotals(wallets, 'Savings')) },
  ]

  return (
    <div className="lg:flex lg:items-end lg:justify-between lg:gap-10">
      <div>
        <h1 className="mt-3.5 text-xl font-semibold lg:mt-0 lg:text-[1.375rem]">{isShort ? 'Te faltan' : 'Te quedan'}</h1>
        <p>
          <Money
            amount={Math.abs(main.left)}
            symbol
            currency={main.currency}
            className={cn(
              'block font-extrabold tracking-[-0.03em] lg:text-[clamp(4.5rem,9vw,7.25rem)]',
              // A longer figure has to be smaller to stay in one line.
              Math.abs(main.left) >= 10_000 ? 'text-[clamp(2.75rem,15vw,4rem)]' : 'text-[clamp(3.25rem,19.5vw,4.75rem)]',
              'leading-[0.98]',
            )}
          />
        </p>
        {others.map(({ currency, left }) => (
          <p key={currency} className="mt-1 text-lg font-semibold">
            {left < 0 ? 'Te faltan ' : 'y '}
            {formatMoney(Math.abs(left))} {currency}
          </p>
        ))}
        <p className="mt-2.5 text-base lg:hidden">
          {main.owes > 0
            ? `Tienes ${formatMoney(main.has)} y debes ${formatMoney(main.owes)} ${debt}.`
            : 'Es todo lo que tienes para el día a día: no debes nada a crédito.'}
        </p>
      </div>
      <dl className="mb-2 hidden flex-wrap justify-end gap-x-12 gap-y-3 lg:flex">
        {figures.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-lg">{label}</dt>
            <dd className="text-[2.5rem] leading-[1.1] font-bold tracking-tight">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

const TITLE_CLASS = 'text-[1.1875rem] font-bold lg:text-[1.3125rem]'

function SpendingSection({ transactions, currency }: { transactions: Transaction[]; currency: string }) {
  const month = formatMonthName(toMonth(today())).toLowerCase()
  const { categories, total, others } = getSpending(transactions, currency)
  const totals = [...(total > 0 ? [{ currency, amount: total }] : []), ...others]

  return (
    <section aria-label="Gasto del mes" className="min-w-0">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className={TITLE_CLASS}>Así se fue {month}</h2>
        {totals.length > 0 && <span className="font-bold lg:text-[1.3125rem]">{describeTotals(totals)}</span>}
      </div>
      {categories.length > 0 ? (
        <SpendingCoins categories={categories} month={month} />
      ) : (
        <MessageState
          title={`Aún no gastas en ${month}`}
          className="py-10"
          action={
            <Link to={REGISTER_PATH} className={buttonVariants({ variant: 'principal' })}>
              Registrar un gasto
            </Link>
          }
        />
      )}
    </section>
  )
}

function UpcomingSection({ plans, pending }: { plans: Transaction[]; pending: Transaction[] }) {
  const upcoming = getUpcoming(plans, pending)

  return (
    <section aria-label="Lo que viene" className="min-w-0">
      <h2 className={cn(TITLE_CLASS, 'mb-1 lg:mb-2', upcoming.length > 0 && 'max-lg:sr-only')}>Lo que viene</h2>
      {upcoming.length > 0 ? (
        <UpcomingList upcoming={upcoming} />
      ) : (
        <p className="text-tinta-suave">
          Nada por ahora.{' '}
          <Link to={`${REGISTER_PATH}?tipo=planificar`} className="font-semibold text-tinta underline underline-offset-4">
            Planifica un gasto o un ingreso
          </Link>
        </p>
      )}
    </section>
  )
}

function WalletsSection({ title, wallets, className }: { title: ReactNode; wallets: Wallet[]; className?: string }) {
  if (wallets.length === 0) return null
  return (
    <section className={className}>
      <h2 className={cn(TITLE_CLASS, 'mb-2')}>{title}</h2>
      <ul>
        {wallets.map((wallet) => (
          <li key={wallet.walletId}>
            <Link
              to={walletPath(wallet.walletId)}
              className="-mx-3 block rounded-2xl px-3 transition-colors hover:bg-patina-clara/60"
            >
              <WalletRow wallet={wallet} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
