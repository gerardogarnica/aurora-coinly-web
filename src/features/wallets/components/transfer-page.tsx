import { useState } from 'react'
import { ArrowDownUp, Check, ChevronDown } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { WALLETS_PATH } from '@/app/layout/nav-items'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Sheet } from '@/components/ui/sheet'
import { Box } from '@/shared/components/box'
import { DateField } from '@/shared/components/date-field'
import { FormError } from '@/shared/components/form-error'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { MessageState } from '@/shared/components/message-state'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'
import { today } from '@/shared/lib/dates'
import { formatMoney, parseMoney } from '@/shared/lib/money'
import { walletPath } from '../constants/paths'
import { useWalletMutation, useWallets } from '../hooks/use-wallets'
import { transferBetweenWallets, type Wallet } from '../services/wallets.service'
import { WalletRow } from './wallet-row'

export function TransferPage() {
  const [searchParams] = useSearchParams()
  const query = useWallets()
  const wallets = query.data?.filter((wallet) => !wallet.isArchived) ?? []

  if (query.data && wallets.length >= 2) return <TransferFields wallets={wallets} fromId={searchParams.get('desde')} />

  return (
    <>
      <PageHeader title="Transferir" back={{ to: WALLETS_PATH, label: 'Cerrar', close: true }} />
      {query.isError && <QueryError title="No pudimos cargar tus cuentas" query={query} />}
      {query.isPending && (
        <div className="contenedor pt-6">
          <ListSkeleton rows={2} />
        </div>
      )}
      {query.data && (
        <MessageState
          title="Necesitas al menos dos cuentas"
          action={
            <Link to={WALLETS_PATH} className={buttonVariants()}>
              Volver a tus cuentas
            </Link>
          }
        />
      )}
    </>
  )
}

/** By default, from the everyday money to the savings. */
function chooseDestination(wallets: Wallet[], source: Wallet): Wallet {
  const others = wallets.filter((wallet) => wallet.walletId !== source.walletId)
  const sameCurrency = others.filter((wallet) => wallet.currencyCode === source.currencyCode)
  return sameCurrency.find((wallet) => wallet.type !== source.type) ?? sameCurrency[0] ?? others[0]
}

function TransferFields({ wallets, fromId }: { wallets: Wallet[]; fromId: string | null }) {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [day, setDay] = useState(today)
  const [choosing, setChoosing] = useState<'source' | 'destination' | null>(null)
  const [wasSent, setWasSent] = useState(false)
  const [ends, setEnds] = useState(() => {
    const source =
      wallets.find((wallet) => wallet.walletId === fromId) ??
      wallets.find((wallet) => wallet.type === 'Daily') ??
      wallets[0]
    return { source: source.walletId, destination: chooseDestination(wallets, source).walletId }
  })
  const { mutate: transfer, isPending, error } = useWalletMutation(transferBetweenWallets)

  const find = (id: string) => wallets.find((wallet) => wallet.walletId === id) ?? wallets[0]
  const source = find(ends.source)
  const destination = find(ends.destination)
  const amount = parseMoney(text)

  const problem =
    amount === null || amount <= 0
      ? 'Escribe cuánto quieres mover'
      : source.currencyCode !== destination.currencyCode
        ? 'Las dos cuentas deben tener la misma moneda'
        : !source.allowNegative && amount > source.balance
          ? `No alcanza: en ${source.name} hay ${formatMoney(source.balance)}`
          : null
  // Being short of money is worth saying at once; the rest, only after trying.
  const visibleProblem = wasSent || (amount !== null && amount > 0) ? problem : null

  const choose = (id: string) => {
    setEnds((current) => {
      const other = choosing === 'source' ? current.destination : current.source
      // Choosing the account of the other end swaps them.
      if (id === other) return { source: current.destination, destination: current.source }
      return choosing === 'source' ? { ...current, source: id } : { ...current, destination: id }
    })
    setChoosing(null)
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setWasSent(true)
        if (problem || amount === null) return
        transfer(
          {
            sourceWalletId: source.walletId,
            destinationWalletId: destination.walletId,
            amount,
            transferredOn: day,
          },
          { onSuccess: () => navigate(walletPath(source.walletId), { replace: true }) },
        )
      }}
    >
      <PageHeader title="Transferir" back={{ to: WALLETS_PATH, label: 'Cerrar sin transferir', close: true }}>
        <label htmlFor="transfer-amount" className="mt-4 block text-center font-medium">
          ¿Cuánto mueves?
        </label>
        <div className="flex justify-center text-[clamp(3rem,19vw,5rem)] leading-none font-extrabold tracking-tighter">
          {source.currencyCode === 'USD' && <span aria-hidden="true">$</span>}
          <input
            id="transfer-amount"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            placeholder="0.00"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onBlur={() => amount !== null && setText(formatMoney(amount))}
            aria-invalid={!!visibleProblem}
            aria-describedby={visibleProblem ? 'transfer-problem' : undefined}
            className="field-sizing-content min-w-[2ch] max-w-full bg-transparent placeholder:opacity-50 focus-visible:outline-none"
          />
        </div>
      </PageHeader>

      <div className="contenedor pt-5.5">
        <div className="mx-auto max-w-lg">
          <EndCard label="Sale de" wallet={source} change={-(amount ?? 0)} onClick={() => setChoosing('source')} />
          <button
            type="button"
            aria-label="Intercambiar las cuentas"
            onClick={() => setEnds(({ source, destination }) => ({ source: destination, destination: source }))}
            className="relative mx-auto -my-2.25 grid size-12 place-items-center rounded-full border-2 border-tinta bg-papel transition-colors hover:bg-patina-clara"
          >
            <ArrowDownUp aria-hidden="true" size={21} strokeWidth={2.3} />
          </button>
          <EndCard
            label="Entra en"
            wallet={destination}
            change={amount ?? 0}
            onClick={() => setChoosing('destination')}
          />
          <div className="mt-3.5">
            <DateField label="Fecha de la transferencia" value={day} onChange={setDay} max={today()} />
          </div>

          <p className="mt-8 mb-3.5 text-base">Mover dinero entre tus cuentas no cuenta como gasto.</p>
          {visibleProblem && (
            <p id="transfer-problem" role="alert" className="mb-3 font-semibold text-exceso">
              {visibleProblem}
            </p>
          )}
          <FormError error={error} />
          <Button type="submit" variant="principal" size="lg" className="h-14.5 w-full" disabled={isPending}>
            Transferir{amount ? ` ${formatMoney(amount)}` : ''}
          </Button>
        </div>
      </div>

      <Sheet
        title={choosing === 'source' ? '¿De dónde sale?' : '¿A dónde entra?'}
        open={choosing !== null}
        onClose={() => setChoosing(null)}
      >
        <ul>
          {wallets.map((wallet) => {
            const isChosen = wallet === (choosing === 'source' ? source : destination)
            return (
              <li key={wallet.walletId}>
                <button
                  type="button"
                  aria-pressed={isChosen}
                  onClick={() => choose(wallet.walletId)}
                  className="-mx-2 block w-[calc(100%+1rem)] rounded-2xl px-2 text-left transition-colors hover:bg-patina-clara"
                >
                  <WalletRow
                    wallet={wallet}
                    end={
                      <span className="flex items-center gap-2 font-bold">
                        {formatMoney(wallet.balance)}
                        {isChosen && <Check aria-hidden="true" size={21} strokeWidth={3} />}
                      </span>
                    }
                  />
                </button>
              </li>
            )
          })}
        </ul>
      </Sheet>
    </form>
  )
}

interface EndCardProps {
  label: string
  wallet: Wallet
  /** What the transfer adds to its balance, negative when it comes out. */
  change: number
  onClick: () => void
}

function EndCard({ label, wallet, change, onClick }: EndCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3.5 rounded-[1.375rem] border-2 border-borde px-4 py-3.5 text-left transition-colors hover:border-tinta"
    >
      <Box icon={wallet.icon} color={wallet.color} className="size-12" />
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block text-nota text-tinta-suave">{label}</span>
        <span className="block text-lg font-bold">{wallet.name}</span>
        <span className="block text-base">
          {formatMoney(wallet.balance)}
          {change !== 0 && (
            <>
              <span aria-hidden="true"> → </span>
              <span className="sr-only"> quedará en </span>
              <strong>{formatMoney(wallet.balance + change)}</strong>
            </>
          )}
        </span>
      </span>
      <ChevronDown aria-hidden="true" size={22} />
    </button>
  )
}
