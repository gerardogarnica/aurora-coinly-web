import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { PURPOSE_LABEL } from '@/features/wallets/constants/labels'
import { NEW_WALLET_PATH } from '@/features/wallets/constants/paths'
import { useWallets } from '@/features/wallets/hooks/use-wallets'
import type { Wallet } from '@/features/wallets/services/wallets.service'
import { Box } from '@/shared/components/box'
import { MessageState } from '@/shared/components/message-state'
import { formatMonth, today, toMonth } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { useOrigin } from '@/shared/lib/use-origin'
import { newContributionPath, PLAN_PARAM, savingsPath } from '../constants/paths'
import { useContributions, usePlanMutation } from '../hooks/use-plan'
import { usePlanMonth } from '../hooks/use-plan-month'
import { saveSchedule } from '../lib/save-schedule'
import { amountIn, hasEnded } from '../lib/schedule'
import { createContribution, type Contribution, type NewSchedule } from '../services/plan.service'
import { AvailableChange } from './available-change'
import { ChoiceStep } from './choice-step'
import { FormGate } from '@/shared/components/form-gate'
import { MonthlyAmountForm } from './monthly-amount-form'
import { RemoveButton } from './remove-button'

/** First which savings account, then how much. */
export function NewContributionPage() {
  const viewed = usePlanMonth()
  const month = viewed < toMonth(today()) ? toMonth(today()) : viewed
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const closeTo = useOrigin(savingsPath(month))
  const walletsQuery = useWallets()
  const contributionsQuery = useContributions(month)
  const failed = [walletsQuery, contributionsQuery].find((query) => query.isError && !query.data)

  if (failed || !walletsQuery.data || !contributionsQuery.data) {
    return <FormGate title="Agregar aporte" closeTo={closeTo} failed={failed} />
  }

  const taken = new Set(contributionsQuery.data.map((item) => item.wallet.walletId))
  // What goes to the occasional expenses comes from the annual goals: counting it here would double it.
  const wallets = walletsQuery.data.filter(
    ({ type, purpose, isArchived }) => type === 'Savings' && purpose !== 'OccasionalExpenses' && !isArchived,
  )
  const chosen = wallets.find((wallet) => wallet.walletId === searchParams.get(PLAN_PARAM.wallet))

  if (chosen) return <NewContributionForm wallet={chosen} month={month} closeTo={closeTo} />
  return (
    <ChoiceStep
      title="¿En qué cuenta ahorras?"
      closeTo={closeTo}
      searchLabel="Cuenta"
      choices={wallets
        .filter((wallet) => !taken.has(wallet.walletId))
        .map(({ walletId, name, purpose, icon, color, balance }) => ({
          id: walletId,
          name,
          group: '',
          description: `${purpose ? `${PURPOSE_LABEL[purpose]}. ` : ''}Tiene ${formatMoney(balance)}`,
          leading: <Box icon={icon} color={color} className="size-10.5" />,
        }))}
      onChoose={(id) => navigate(newContributionPath(month, id), { replace: true, state: { from: closeTo } })}
      empty={
        <MessageState
          title={wallets.length > 0 ? 'Todas tus cuentas de ahorro ya tienen un aporte' : 'Aún no tienes una cuenta de ahorro'}
          description="La cuenta para gastos ocasionales no lleva aporte propio: el suyo sale de tus metas anuales."
          action={
            <Link to={NEW_WALLET_PATH} className={buttonVariants()}>
              Crear cuenta
            </Link>
          }
        />
      }
    />
  )
}

function NewContributionForm({ wallet, month, closeTo }: { wallet: Wallet; month: string; closeTo: string }) {
  const navigate = useNavigate()
  const { mutate, isPending, error } = usePlanMutation(
    (schedule: NewSchedule) => createContribution(wallet.walletId, schedule),
    () => navigate(closeTo, { replace: true }),
  )

  return (
    <MonthlyAmountForm
      title={wallet.name}
      closeTo={closeTo}
      question="¿Cuánto apartas al mes?"
      currency={wallet.currencyCode}
      viewed={month}
      submitLabel="Agregar aporte"
      onSubmit={mutate}
      isPending={isPending}
      error={error}
      summary={(amount, from) => <AvailableChange month={from} currency={wallet.currencyCode} planned={amount} />}
    >
      <p className="text-base text-tinta-suave">
        Coinly no mueve tu dinero: te recuerda cuánto falta y tú haces la transferencia.
      </p>
    </MonthlyAmountForm>
  )
}

export function EditContributionPage() {
  const { id = '' } = useParams()
  const month = usePlanMonth()
  const closeTo = useOrigin(savingsPath(month))
  const query = useContributions(month)
  const contribution = query.data?.find((item) => item.savingsContributionId === id)

  if (!query.data) return <FormGate title="Aporte" closeTo={closeTo} failed={query.isError ? query : undefined} />
  if (!contribution || hasEnded(contribution)) {
    return (
      <FormGate title={contribution?.wallet.name ?? 'Aporte'} closeTo={closeTo}>
        <MessageState
          title={
            contribution
              ? `Este aporte terminó en ${formatMonth(toMonth(contribution.lastMonth ?? month)).toLowerCase()}`
              : 'Ese aporte ya no existe'
          }
          action={
            <Link to={closeTo} className={buttonVariants()}>
              Volver
            </Link>
          }
        />
      </FormGate>
    )
  }
  return <EditContributionForm contribution={contribution} month={month} closeTo={closeTo} />
}

interface EditContributionFormProps {
  contribution: Contribution
  month: string
  closeTo: string
}

function EditContributionForm({ contribution, month, closeTo }: EditContributionFormProps) {
  const navigate = useNavigate()
  const { savingsContributionId: id, wallet, currency, amount: planned, contributed, withdrawn } = contribution
  const { mutate, isPending, error } = usePlanMutation(
    (schedule: NewSchedule) => saveSchedule('contributions', id, contribution, schedule),
    () => navigate(closeTo, { replace: true }),
  )

  return (
    <MonthlyAmountForm
      title={wallet.name}
      closeTo={closeTo}
      question="¿Cuánto apartas al mes?"
      currency={currency}
      schedule={contribution}
      viewed={month}
      submitLabel="Guardar cambio"
      onSubmit={mutate}
      isPending={isPending}
      error={error}
      after={
        <RemoveButton
          kind="contributions"
          id={id}
          schedule={contribution}
          noun="aporte"
          name={wallet.name}
          doneTo={closeTo}
        />
      }
      summary={(amount, from) => (
        <AvailableChange month={from} currency={currency} planned={amount - amountIn(contribution, from)} />
      )}
    >
      <p className="text-base">
        En {formatMonth(month).toLowerCase()} apartaste <strong>{formatMoney(contributed)}</strong> de {formatMoney(planned)}
        {withdrawn > 0 && ` y sacaste ${formatMoney(withdrawn)}`}.
      </p>
    </MonthlyAmountForm>
  )
}
