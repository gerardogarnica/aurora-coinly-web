import { ArrowLeft, ArrowLeftRight } from 'lucide-react'
import { Link, NavLink, useMatch, useParams } from 'react-router-dom'
import { WALLETS_PATH } from '@/app/layout/nav-items'
import { ProfileLink } from '@/app/layout/profile-link'
import { buttonVariants } from '@/components/ui/button-variants'
import { IconLink } from '@/components/ui/icon-button'
import { cn } from '@/lib/utils'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { MessageState } from '@/shared/components/message-state'
import { Money } from '@/shared/components/money'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'
import { formatMoney } from '@/shared/lib/money'
import { PURPOSE_LABEL } from '../constants/labels'
import { METHODS_PATH, transferFromPath } from '../constants/paths'
import { useMethods, useWallets } from '../hooks/use-wallets'
import { getTotals } from '../lib/totals'
import type { PaymentMethod } from '../services/methods.service'
import type { Wallet, WalletType } from '../services/wallets.service'
import { MethodList } from './method-list'
import { WalletHistory } from './wallet-history'
import { WalletList } from './wallet-list'

/** Accounts, one account and the payment methods: three screens on a phone, one on a desktop. */
export function WalletsPage() {
  const { id } = useParams()
  const showsMethods = useMatch(METHODS_PATH) !== null
  const walletsQuery = useWallets()
  const methodsQuery = useMethods()

  const wallets = walletsQuery.data?.filter((wallet) => !wallet.isArchived) ?? []
  const methods = methodsQuery.data ?? []
  const selected = walletsQuery.data?.find((wallet) => wallet.walletId === id)
  const shown = selected ?? wallets[0]

  return (
    <>
      <div className={cn(selected && 'hidden lg:block')}>
        <Totals wallets={walletsQuery.data} />
      </div>
      {selected && <WalletBand wallet={selected} methods={methods} />}

      <div className="contenedor pt-3 lg:grid lg:grid-cols-3 lg:gap-12 lg:pt-6">
        <section aria-label="Tus cuentas" className={cn('min-w-0', (id || showsMethods) && 'hidden lg:block')}>
          {walletsQuery.isPending && <ListSkeleton />}
          {walletsQuery.isError && <QueryError title="No pudimos cargar tus cuentas" query={walletsQuery} />}
          {walletsQuery.data && (
            <WalletList wallets={wallets} methods={methods} selectedId={id} shownId={shown?.walletId} />
          )}
        </section>

        <div className={cn('min-w-0 lg:block', !id && 'hidden')}>
          {id && walletsQuery.data && !selected && (
            <MessageState
              title="Esa cuenta ya no existe"
              action={
                <Link to={WALLETS_PATH} className={buttonVariants()}>
                  Ver tus cuentas
                </Link>
              }
            />
          )}
          {shown && (!id || selected) && (
            <>
              <div className="hidden lg:block">
                <h2 className="text-[1.3125rem] font-bold">{shown.name}</h2>
                {wallets.length > 1 && !shown.isArchived && (
                  <Link
                    to={transferFromPath(shown.walletId)}
                    className={cn(buttonVariants({ variant: 'principal' }), 'my-3')}
                  >
                    <ArrowLeftRight aria-hidden="true" size={19} strokeWidth={2.6} />
                    Transferir
                  </Link>
                )}
              </div>
              <WalletHistory key={shown.walletId} wallet={shown} />
            </>
          )}
        </div>

        <section aria-label="Métodos de pago" className={cn('min-w-0 lg:block', !showsMethods && 'hidden')}>
          <h2 className="hidden text-[1.3125rem] font-bold lg:block">Métodos de pago</h2>
          {methodsQuery.isPending && <ListSkeleton rows={4} />}
          {methodsQuery.isError && <QueryError title="No pudimos cargar tus métodos de pago" query={methodsQuery} />}
          {methodsQuery.data && <MethodList methods={methods} />}
        </section>
      </div>
    </>
  )
}

const TAB_CLASS = 'flex h-13 flex-1 items-center justify-center rounded-full border-2 border-tinta px-1 text-base font-semibold whitespace-nowrap max-[359px]:text-nota'

function Totals({ wallets }: { wallets?: Wallet[] }) {
  return (
    <PageHeader
      title="Cuentas"
      action={
        <div className="lg:hidden">
          <ProfileLink />
        </div>
      }
      className="mb-6.5 lg:mb-0"
    >
      <dl className="mt-2 mb-3 grid min-h-15 grid-cols-2 gap-3 lg:mb-0 lg:flex lg:gap-14">
        {wallets && (
          <>
            <Total label="Día a día" wallets={wallets} type="Daily" />
            <Total label="Ahorro" wallets={wallets} type="Savings" />
          </>
        )}
      </dl>
      <nav aria-label="Ver" className="absolute inset-x-4 bottom-0 flex translate-y-1/2 gap-1.5 lg:hidden">
        <NavLink
          to={WALLETS_PATH}
          end
          className={({ isActive }) => cn(TAB_CLASS, isActive ? 'bg-tinta text-papel' : 'bg-papel')}
        >
          Tus cuentas
        </NavLink>
        <NavLink
          to={METHODS_PATH}
          className={({ isActive }) => cn(TAB_CLASS, isActive ? 'bg-tinta text-papel' : 'bg-papel')}
        >
          Métodos de pago
        </NavLink>
      </nav>
    </PageHeader>
  )
}

function Total({ label, wallets, type }: { label: string; wallets: Wallet[]; type: WalletType }) {
  const [main, ...others] = getTotals(wallets, type)

  return (
    <div className="min-w-0">
      <dt className="font-semibold lg:text-xl">{label}</dt>
      <dd>
        <Money
          amount={main.amount}
          className="text-[clamp(1.5rem,9vw,2.25rem)] leading-[1.1] font-extrabold tracking-tight lg:text-[4.5rem] lg:leading-none"
        />
        {others.map(({ currency, amount }) => (
          <span key={currency} className="block font-semibold">
            {formatMoney(amount)} {currency}
          </span>
        ))}
      </dd>
    </div>
  )
}

/** The band of one account. Only on a phone, where its history is its own screen. */
function WalletBand({ wallet, methods }: { wallet: Wallet; methods: PaymentMethod[] }) {
  const names = methods
    .filter((method) => !method.isArchived && method.wallet?.walletId === wallet.walletId)
    .map((method) => method.name)

  return (
    <header className={cn('relative bg-patina px-5 pt-3 lg:hidden', wallet.isArchived ? 'pb-6' : 'mb-6 pb-11')}>
      <div className="flex items-center gap-1">
        <IconLink to={WALLETS_PATH} icon={ArrowLeft} label="Volver a cuentas" className="-ml-3" />
        <h1 className="min-w-0 flex-1 text-[1.375rem] font-bold">{wallet.name}</h1>
      </div>
      <Money
        amount={wallet.balance}
        symbol={wallet.currencyCode === 'USD'}
        className="mt-3.5 block text-[clamp(2.5rem,16vw,4rem)] leading-none font-extrabold tracking-tighter"
      />
      <p className="mt-2 text-base">
        {wallet.purpose
          ? `Es tu ahorro para: ${PURPOSE_LABEL[wallet.purpose].toLowerCase()}.`
          : names.length > 0
            ? `De aquí salen tus pagos con ${new Intl.ListFormat('es').format(names)}.`
            : 'Ningún método de pago sale de aquí.'}
      </p>
      {!wallet.isArchived && (
        <Link
          to={transferFromPath(wallet.walletId)}
          className={cn(
            buttonVariants({ variant: 'principal', size: 'lg' }),
            'absolute inset-x-5 bottom-0 translate-y-1/2 text-base',
          )}
        >
          <ArrowLeftRight aria-hidden="true" size={19} strokeWidth={2.6} />
          Transferir
        </Link>
      )}
    </header>
  )
}
