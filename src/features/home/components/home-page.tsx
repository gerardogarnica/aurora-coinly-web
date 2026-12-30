import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { REGISTER_PATH } from '@/app/layout/nav-items'
import { ProfileLink } from '@/app/layout/profile-link'
import { buttonVariants } from '@/components/ui/button-variants'
import { WalletRow } from '@/features/wallets/components/wallet-row'
import { NEW_WALLET_PATH, walletPath } from '@/features/wallets/constants/paths'
import { cn } from '@/lib/utils'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { MessageState } from '@/shared/components/message-state'
import { Money } from '@/shared/components/money'
import { QueryError } from '@/shared/components/query-error'
import { formatMonthName, toMonth } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { describeTotals } from '@/shared/lib/sum-by-currency'
import { useDashboard } from '../hooks/use-dashboard'
import { describeDebt, orderCurrencies } from '../lib/currencies'
import { describeUpcoming, type Upcoming } from '../lib/upcoming'
import type { CurrencySummary, DashboardWallet } from '../services/dashboard.service'
import { SpendingCoins } from './spending-coins'
import { UpcomingList } from './upcoming-list'

/** How much is left, where it went and what comes next. */
export function HomePage() {
  const query = useDashboard()
  const dashboard = query.data
  const failed = query.isError && !dashboard
  const wallets = dashboard?.wallets ?? []
  const currencies = dashboard ? orderCurrencies(dashboard) : []

  return (
    <>
      <header className="bg-patina">
        <div className="contenedor pt-4 pb-6 lg:pt-5.5 lg:pb-8.5">
          <div className="flex items-center justify-between lg:hidden">
            <span className="text-[1.375rem] font-extrabold">Coinly</span>
            <ProfileLink />
          </div>
          {wallets.length > 0 ? (
            <Balance currencies={currencies} />
          ) : (
            <div className={cn(!dashboard && !failed && 'min-h-32')}>
              <h1 className="mt-3.5 text-xl font-semibold lg:mt-0 lg:text-[1.375rem]">Inicio</h1>
            </div>
          )}
        </div>
      </header>

      {failed && <QueryError title="No pudimos cargar tu inicio" query={query} />}
      {!failed && !dashboard && (
        <div className="contenedor pt-5">
          <ListSkeleton />
        </div>
      )}
      {dashboard && wallets.length === 0 && (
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
      {dashboard && wallets.length > 0 && (
        <div className="contenedor grid gap-3.5 pt-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-11 lg:pt-7">
          <SpendingSection currencies={currencies} month={formatMonthName(toMonth(dashboard.today)).toLowerCase()} />
          <UpcomingSection upcoming={describeUpcoming(dashboard)} />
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

/** Of several currencies, only those with something in them. */
const toTotals = (currencies: CurrencySummary[], field: 'saved' | 'spent') =>
  currencies.filter((item) => item[field] !== 0).map((item) => ({ currency: item.currency, amount: item[field] }))

function Balance({ currencies }: { currencies: CurrencySummary[] }) {
  const [main, ...rest] = currencies
  const others = rest.filter(({ balance, owed }) => balance !== 0 || owed !== 0)
  const debt = describeDebt(main.debts)
  const isShort = main.remaining < 0
  const figures = [
    { label: 'Tienes para el día a día', value: formatMoney(main.balance) },
    ...(main.owed > 0 ? [{ label: `Debes ${debt}`, value: formatMoney(main.owed) }] : []),
    { label: 'Has ahorrado', value: describeTotals(toTotals(currencies, 'saved')) || formatMoney(0) },
  ]

  return (
    <div className="lg:flex lg:items-end lg:justify-between lg:gap-10">
      <div>
        <h1 className="mt-3.5 text-xl font-semibold lg:mt-0 lg:text-[1.375rem]">{isShort ? 'Te faltan' : 'Te quedan'}</h1>
        <p>
          <Money
            amount={Math.abs(main.remaining)}
            symbol
            currency={main.currency}
            className={cn(
              'block font-extrabold tracking-[-0.03em] lg:text-[clamp(4.5rem,9vw,7.25rem)]',
              // A longer figure has to be smaller to stay in one line.
              Math.abs(main.remaining) >= 10_000 ? 'text-[clamp(2.75rem,15vw,4rem)]' : 'text-[clamp(3.25rem,19.5vw,4.75rem)]',
              'leading-[0.98]',
            )}
          />
        </p>
        {others.map(({ currency, remaining }) => (
          <p key={currency} className="mt-1 text-lg font-semibold">
            {remaining < 0 ? 'Te faltan ' : 'y '}
            {formatMoney(Math.abs(remaining))} {currency}
          </p>
        ))}
        <p className="mt-2.5 text-base lg:hidden">
          {main.owed > 0
            ? `Tienes ${formatMoney(main.balance)} y debes ${formatMoney(main.owed)} ${debt}.`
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

function SpendingSection({ currencies, month }: { currencies: CurrencySummary[]; month: string }) {
  // Coins of different currencies can't be compared: the others only go in the total.
  const { categories } = currencies[0]
  const totals = toTotals(currencies, 'spent')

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

function UpcomingSection({ upcoming }: { upcoming: Upcoming[] }) {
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

function WalletsSection({ title, wallets, className }: { title: ReactNode; wallets: DashboardWallet[]; className?: string }) {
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
