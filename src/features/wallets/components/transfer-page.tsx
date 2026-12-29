import { useState } from 'react'
import { ArrowDownUp } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { WALLETS_PATH } from '@/app/layout/nav-items'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { AmountInput } from '@/shared/components/amount-input'
import { DateField } from '@/shared/components/date-field'
import { FormError } from '@/shared/components/form-error'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { MessageState } from '@/shared/components/message-state'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'
import { today } from '@/shared/lib/dates'
import { formatMoney, parseMoney } from '@/shared/lib/money'
import { useOrigin } from '@/shared/lib/use-origin'
import { walletPath } from '../constants/paths'
import { useWalletMutation, useWallets } from '../hooks/use-wallets'
import { transferBetweenWallets, type Wallet } from '../services/wallets.service'
import { WalletCard, WalletSheet } from './wallet-card'

export function TransferPage() {
  const [searchParams] = useSearchParams()
  const closeTo = useOrigin(WALLETS_PATH)
  const query = useWallets()
  const wallets = query.data?.filter((wallet) => !wallet.isArchived) ?? []

  if (query.data && wallets.length >= 2) {
    return (
      <TransferFields
        wallets={wallets}
        fromId={searchParams.get('desde')}
        toId={searchParams.get('hacia')}
        initialAmount={parseMoney(searchParams.get('monto') ?? '')}
      />
    )
  }

  return (
    <>
      <PageHeader title="Transferir" back={{ to: closeTo, label: 'Cerrar', close: true }} />
      {query.isError && !query.data && <QueryError title="No pudimos cargar tus cuentas" query={query} />}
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

/** By default, the first everyday account with money of the same currency. */
function chooseSource(wallets: Wallet[], destination?: Wallet): Wallet {
  const others = wallets.filter((wallet) => wallet !== destination)
  const daily = others.filter((wallet) => wallet.type === 'Daily')
  return daily.find((wallet) => !destination || wallet.currencyCode === destination.currencyCode) ?? daily[0] ?? others[0]
}

/** By default, from the everyday money to the savings. */
function chooseDestination(wallets: Wallet[], source: Wallet): Wallet {
  const others = wallets.filter((wallet) => wallet.walletId !== source.walletId)
  const sameCurrency = others.filter((wallet) => wallet.currencyCode === source.currencyCode)
  return sameCurrency.find((wallet) => wallet.type !== source.type) ?? sameCurrency[0] ?? others[0]
}

interface TransferFieldsProps {
  wallets: Wallet[]
  /** What the address already chose. */
  fromId: string | null
  toId: string | null
  initialAmount: number | null
}

function TransferFields({ wallets, fromId, toId, initialAmount }: TransferFieldsProps) {
  const navigate = useNavigate()
  const [text, setText] = useState(initialAmount ? formatMoney(initialAmount) : '')
  const [day, setDay] = useState(today)
  const [choosing, setChoosing] = useState<'source' | 'destination' | null>(null)
  const [wasSent, setWasSent] = useState(false)
  const [ends, setEnds] = useState(() => {
    const destination = wallets.find((wallet) => wallet.walletId === toId && toId !== fromId)
    const source = wallets.find((wallet) => wallet.walletId === fromId) ?? chooseSource(wallets, destination)
    return { source: source.walletId, destination: (destination ?? chooseDestination(wallets, source)).walletId }
  })
  const { mutate: transfer, isPending, error } = useWalletMutation(transferBetweenWallets)

  const find = (id: string) => wallets.find((wallet) => wallet.walletId === id) ?? wallets[0]
  const source = find(ends.source)
  const destination = find(ends.destination)
  const closeTo = useOrigin(WALLETS_PATH)
  const doneTo = useOrigin(walletPath(source.walletId))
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
          { onSuccess: () => navigate(doneTo, { replace: true }) },
        )
      }}
    >
      <PageHeader title="Transferir" back={{ to: closeTo, label: 'Cerrar sin transferir', close: true }}>
        <AmountInput
          label="¿Cuánto mueves?"
          currency={source.currencyCode}
          value={text}
          onChange={setText}
          problemId={visibleProblem ? 'transfer-problem' : undefined}
        />
      </PageHeader>

      <div className="contenedor pt-5.5">
        <div className="mx-auto max-w-lg">
          <WalletCard label="Sale de" wallet={source} change={-(amount ?? 0)} onClick={() => setChoosing('source')} />
          <button
            type="button"
            aria-label="Intercambiar las cuentas"
            onClick={() => setEnds(({ source, destination }) => ({ source: destination, destination: source }))}
            className="relative mx-auto -my-2.25 grid size-12 place-items-center rounded-full border-2 border-tinta bg-papel transition-colors hover:bg-patina-clara"
          >
            <ArrowDownUp aria-hidden="true" size={21} strokeWidth={2.3} />
          </button>
          <WalletCard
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

      <WalletSheet
        title={choosing === 'source' ? '¿De dónde sale?' : '¿A dónde entra?'}
        open={choosing !== null}
        onClose={() => setChoosing(null)}
        wallets={wallets}
        chosen={choosing === 'source' ? source : destination}
        onChoose={(wallet) => choose(wallet.walletId)}
      />
    </form>
  )
}
