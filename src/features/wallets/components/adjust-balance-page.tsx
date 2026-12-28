import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { PillGroup } from '@/components/ui/pill-group'
import { SwitchField } from '@/components/ui/switch-field'
import { TextField } from '@/components/ui/text-field'
import { AmountInput } from '@/shared/components/amount-input'
import { Box } from '@/shared/components/box'
import { FormError } from '@/shared/components/form-error'
import { FormBody, FormFooter } from '@/shared/components/form-layout'
import { Money } from '@/shared/components/money'
import { PageHeader } from '@/shared/components/page-header'
import { dayBefore, today } from '@/shared/lib/dates'
import { formatMoney, parseMoney } from '@/shared/lib/money'
import { walletPath } from '../constants/paths'
import { useWalletMutation } from '../hooks/use-wallets'
import { adjustBalance, type BalanceAdjustment, type Wallet } from '../services/wallets.service'
import { WalletGate } from './wallet-gate'

/** `WalletHistory.MaxDescriptionLength` in the API. */
const MAX_REASON = 100

/**
 * The API takes today and yesterday, but by its own clock, in UTC. In the evening in Ecuador it is
 * already tomorrow there, so our yesterday is refused.
 */
function canUseYesterday(): boolean {
  const now = new Date()
  return now.getDate() === now.getUTCDate()
}

export function AdjustBalancePage() {
  return <WalletGate title="Ajustar saldo">{(wallet) => <AdjustBalanceForm key={wallet.walletId} wallet={wallet} />}</WalletGate>
}

function AdjustBalanceForm({ wallet }: { wallet: Wallet }) {
  const navigate = useNavigate()
  const backTo = walletPath(wallet.walletId)
  const [text, setText] = useState('')
  const [isNegative, setIsNegative] = useState(wallet.balance < 0)
  const [reason, setReason] = useState('')
  const [when, setWhen] = useState<'today' | 'yesterday'>('today')
  const [wasSent, setWasSent] = useState(false)
  const { mutate: adjust, isPending, error } = useWalletMutation((adjustment: BalanceAdjustment) =>
    adjustBalance(wallet.walletId, adjustment),
  )

  const typed = parseMoney(text)
  const balance = typed === null ? null : isNegative ? -typed : typed
  const difference = balance === null ? 0 : Math.round((balance - wallet.balance) * 100) / 100

  const problem =
    balance === null ? 'Escribe cuánto hay de verdad' : difference === 0 ? 'Coinly ya tiene ese saldo' : null
  const visibleProblem = wasSent || balance !== null ? problem : null

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setWasSent(true)
        if (problem || balance === null) return
        adjust(
          { balance, adjustedOn: when === 'today' ? today() : dayBefore(today()), notes: reason.trim() || null },
          { onSuccess: () => navigate(backTo, { replace: true }) },
        )
      }}
    >
      <PageHeader title="Ajustar saldo" back={{ to: backTo, label: 'Cerrar sin ajustar', close: true }}>
        <AmountInput
          label="¿Cuánto hay de verdad?"
          currency={wallet.currencyCode}
          value={text}
          onChange={setText}
          placeholder={formatMoney(Math.abs(wallet.balance))}
          negative={isNegative}
          problemId={visibleProblem ? 'adjust-problem' : undefined}
        />
      </PageHeader>

      <FormBody>
        <div className="flex items-center gap-3.5 rounded-[1.375rem] border-2 border-borde px-4 py-3.5">
          <Box icon={wallet.icon} color={wallet.color} className="size-12" />
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block text-lg font-bold">{wallet.name}</span>
            <span className="text-base">En Coinly hay {formatMoney(wallet.balance)}</span>
          </span>
          {difference !== 0 && (
            <span className="text-right leading-snug">
              <span className="block text-nota text-tinta-suave">Ajuste</span>
              <Money amount={difference} signed className="text-lg" />
            </span>
          )}
        </div>
        {wallet.allowNegative && (
          <SwitchField
            label="Está en negativo"
            hint="Usaste parte del sobregiro."
            checked={isNegative}
            onChange={(event) => setIsNegative(event.target.checked)}
          />
        )}
        <TextField
          label="¿Por qué cambió?"
          placeholder="Opcional"
          autoComplete="off"
          maxLength={MAX_REASON}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        {canUseYesterday() && (
          <div>
            <p aria-hidden="true" className="mb-2 font-semibold">
              ¿Cuándo lo revisaste?
            </p>
            <PillGroup
              label="¿Cuándo lo revisaste?"
              options={[
                { value: 'today', label: 'Hoy' },
                { value: 'yesterday', label: 'Ayer' },
              ]}
              value={when}
              onChange={setWhen}
            />
          </div>
        )}
      </FormBody>

      <FormFooter>
        <p className="mb-3.5 text-base">
          Queda en el historial de la cuenta, pero no cuenta como gasto. Si recuerdas en qué se fue, mejor regístralo.
        </p>
        {visibleProblem && (
          <p id="adjust-problem" role="alert" className="mb-3 font-semibold text-exceso">
            {visibleProblem}
          </p>
        )}
        <FormError error={error} />
        <Button type="submit" variant="principal" size="lg" className="h-14.5 w-full" disabled={isPending}>
          {balance === null ? 'Ajustar saldo' : `Dejar en ${formatMoney(balance)}`}
        </Button>
      </FormFooter>
    </form>
  )
}
