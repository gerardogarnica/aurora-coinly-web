import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { DayField } from '@/components/ui/day-field'
import { OptionList } from '@/components/ui/option-list'
import { PillGroup } from '@/components/ui/pill-group'
import { SwitchField } from '@/components/ui/switch-field'
import { Box } from '@/shared/components/box'
import { FormError } from '@/shared/components/form-error'
import { FormBody, FormFooter } from '@/shared/components/form-layout'
import { ListSkeleton } from '@/shared/components/list-skeleton'
import { NameField } from '@/shared/components/name-field'
import { PageHeader } from '@/shared/components/page-header'
import { QueryError } from '@/shared/components/query-error'
import { dayBefore, formatDay, today } from '@/shared/lib/dates'
import { formatMoney } from '@/shared/lib/money'
import { CREDIT_BOX, METHOD_TYPES } from '../constants/labels'
import { METHODS_PATH, NEW_WALLET_PATH } from '../constants/paths'
import { useMethods, useWalletMutation, useWallets } from '../hooks/use-wallets'
import { getStatements } from '../lib/billing-cycle'
import { methodSchema, type MethodForm } from '../schemas/method.schema'
import { createMethod, updateMethod, type MethodUpdate, type PaymentMethod } from '../services/methods.service'
import type { Wallet } from '../services/wallets.service'
import { BillingTimeline } from './billing-timeline'

/** Creates a payment method or, with an id in the address, edits it. */
export function MethodFormPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const walletsQuery = useWallets()
  const methodsQuery = useMethods()
  const method = methodsQuery.data?.find((item) => item.paymentMethodId === id)

  const failed = walletsQuery.isError ? walletsQuery : methodsQuery.isError ? methodsQuery : null
  if (failed) return <QueryError title="No pudimos cargar tus cuentas y métodos" query={failed} />
  if (!walletsQuery.data || !methodsQuery.data) {
    return (
      <div className="contenedor pt-6">
        <ListSkeleton />
      </div>
    )
  }
  if (id && (!method || method.isArchived)) return <Navigate to={METHODS_PATH} replace />

  return (
    <MethodFields
      key={id}
      method={method}
      // The API doesn't let a savings account pay.
      wallets={walletsQuery.data.filter((wallet) => wallet.type === 'Daily' && !wallet.isArchived)}
      preferredWalletId={searchParams.get('cuenta')}
      isFirst={methodsQuery.data.length === 0}
    />
  )
}

interface MethodFieldsProps {
  /** The one to edit. Its type doesn't change. */
  method?: PaymentMethod
  wallets: Wallet[]
  preferredWalletId: string | null
  /** The API makes the first one the default, so there is nothing to ask. */
  isFirst: boolean
}

function MethodFields({ method, wallets, preferredWalletId, isFirst }: MethodFieldsProps) {
  const navigate = useNavigate()
  const { mutate: save, isPending, error } = useWalletMutation(async ({ type, isDefault, ...values }: MethodForm) => {
    const isCredit = type === 'Credit'
    const data: MethodUpdate = {
      name: values.name,
      walletId: isCredit ? null : values.walletId,
      statementCutoffDay: isCredit ? values.cutoffDay : null,
      suggestedPaymentDay: isCredit ? values.paymentDay : null,
      // They have no field yet, and leaving them out would erase them.
      notes: method?.notes ?? null,
    }
    if (method) await updateMethod(method.paymentMethodId, data)
    else await createMethod({ ...data, type, isDefault })
  })
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MethodForm>({
    resolver: zodResolver(methodSchema),
    defaultValues: {
      name: method?.name ?? '',
      type: method?.type ?? 'Immediate',
      walletId:
        (method?.wallet ?? wallets.find((wallet) => wallet.walletId === preferredWalletId) ?? wallets[0])?.walletId ??
        null,
      cutoffDay: method?.statementCutoffDay ?? 20,
      paymentDay: method?.suggestedPaymentDay ?? 5,
      isDefault: false,
    },
  })
  const [type, walletId, cutoffDay, paymentDay] = useWatch({
    control,
    name: ['type', 'walletId', 'cutoffDay', 'paymentDay'],
  })
  const isCredit = type === 'Credit'
  const lacksWallet = !isCredit && wallets.length === 0
  const box = isCredit ? CREDIT_BOX : (wallets.find((wallet) => wallet.walletId === walletId) ?? CREDIT_BOX)

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => save(values, { onSuccess: () => navigate(METHODS_PATH, { replace: true }) }))}
    >
      <PageHeader
        title={method ? 'Editar método de pago' : 'Nuevo método de pago'}
        back={{ to: METHODS_PATH, label: 'Cerrar sin guardar', close: true }}
      >
        <NameField
          leading={<Box icon={box.icon} color={box.color} className="size-21" />}
          error={errors.name?.message}
          {...register('name')}
        />
      </PageHeader>

      <FormBody>
        {!method && (
          <div>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <PillGroup
                  label="Tipo de método"
                  options={METHOD_TYPES}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <p className="mt-2 text-nota text-tinta-suave">
              {isCredit
                ? 'Compras hoy y pagas después, todo junto.'
                : 'El dinero sale de tu cuenta al momento: débito, efectivo o transferencia.'}
            </p>
          </div>
        )}

        {isCredit && (
          <>
            <fieldset>
              <legend className="mb-2 font-bold">¿Qué días del mes?</legend>
              <div className="flex gap-2.5">
                <Controller
                  control={control}
                  name="cutoffDay"
                  render={({ field }) => <DayField label="Corte" value={field.value} onChange={field.onChange} />}
                />
                <Controller
                  control={control}
                  name="paymentDay"
                  render={({ field }) => <DayField label="Pago" value={field.value} onChange={field.onChange} />}
                />
              </div>
            </fieldset>
            <CyclePreview cutoffDay={cutoffDay} paymentDay={paymentDay} />
          </>
        )}

        {!isCredit && wallets.length > 0 && (
          <Controller
            control={control}
            name="walletId"
            render={({ field }) => (
              <OptionList
                label="¿De qué cuenta sale?"
                value={field.value}
                onChange={field.onChange}
                error={errors.walletId?.message}
                options={wallets.map((wallet) => ({
                  value: wallet.walletId,
                  leading: <Box icon={wallet.icon} color={wallet.color} />,
                  title: wallet.name,
                  description: formatMoney(wallet.balance),
                }))}
              />
            )}
          />
        )}
        {lacksWallet && (
          <div className="rounded-3xl bg-patina-clara px-5 py-4">
            <p className="mb-3">Primero necesitas una cuenta del día a día, para saber de dónde sale el dinero.</p>
            <Link to={NEW_WALLET_PATH} className={buttonVariants()}>
              Crear cuenta
            </Link>
          </div>
        )}

        {method && (
          <p className="text-nota text-tinta-suave">
            {isCredit
              ? 'Las compras que ya registraste conservan su fecha de pago.'
              : 'Los gastos que ya registraste se quedan en la cuenta de la que salieron.'}
          </p>
        )}
        {!method && !isFirst && (
          <SwitchField
            label="Usar por defecto"
            hint="Aparece ya elegido al registrar un gasto."
            {...register('isDefault')}
          />
        )}
      </FormBody>

      <FormFooter>
        <FormError error={error} />
        <Button
          type="submit"
          variant="principal"
          size="lg"
          className="h-14.5 w-full"
          disabled={isPending || lacksWallet}
        >
          {method ? 'Guardar cambios' : 'Crear método'}
        </Button>
      </FormFooter>
    </form>
  )
}

/** What the two days mean, with real dates: nobody thinks in cutoffs. */
function CyclePreview({ cutoffDay, paymentDay }: { cutoffDay: number; paymentDay: number }) {
  const now = today()
  const statements = getStatements(cutoffDay, paymentDay, now)
  const [closed, open] = statements

  return (
    <div>
      <BillingTimeline statements={statements} today={now} />
      <p className="mt-3" aria-live="polite">
        <strong className="font-bold">Lo que compres hoy lo pagas el {formatDay(open.payment)}.</strong> Lo que compraste
        hasta el {formatDay(dayBefore(closed.cutoff))}, el {formatDay(closed.payment)}.
      </p>
    </div>
  )
}
