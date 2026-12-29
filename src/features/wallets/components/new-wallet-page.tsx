import { useId, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { WALLETS_PATH } from '@/app/layout/nav-items'
import { Button } from '@/components/ui/button'
import { PillGroup } from '@/components/ui/pill-group'
import { SwitchField } from '@/components/ui/switch-field'
import { DateField } from '@/shared/components/date-field'
import { FormError } from '@/shared/components/form-error'
import { FormBody, FormFooter } from '@/shared/components/form-layout'
import { NameField } from '@/shared/components/name-field'
import { PageHeader } from '@/shared/components/page-header'
import { today } from '@/shared/lib/dates'
import { currencySymbol, formatMoney, parseMoney } from '@/shared/lib/money'
import { getDefaultAppearance, type Appearance } from '../constants/appearance'
import { WALLET_TYPES } from '../constants/labels'
import { walletPath } from '../constants/paths'
import { useWalletMutation } from '../hooks/use-wallets'
import { newWalletSchema, type NewWalletForm } from '../schemas/wallet.schema'
import { createWallet } from '../services/wallets.service'
import { AppearanceButton } from './appearance-button'
import { PurposeField } from './purpose-field'

export function NewWalletPage() {
  const navigate = useNavigate()
  const amountId = useId()
  const { mutate: create, isPending, error } = useWalletMutation(createWallet)
  // Until one is chosen, it follows the type and the purpose.
  const [chosen, setChosen] = useState<Appearance | null>(null)
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<NewWalletForm>({
    resolver: zodResolver(newWalletSchema),
    defaultValues: {
      name: '',
      type: 'Daily',
      purpose: null,
      allowNegative: false,
      amount: '',
      currencyCode: 'USD',
      openedOn: today(),
    },
  })
  const [type, purpose, currencyCode] = useWatch({ control, name: ['type', 'purpose', 'currencyCode'] })
  const isSavings = type === 'Savings'
  const appearance = chosen ?? getDefaultAppearance(isSavings, purpose)

  const submit = (values: NewWalletForm) =>
    create(
      {
        ...values,
        ...appearance,
        amount: parseMoney(values.amount) ?? 0,
        purpose: isSavings ? values.purpose : null,
        allowNegative: !isSavings && values.allowNegative,
        notes: null,
      },
      { onSuccess: (id) => navigate(walletPath(id), { replace: true }) },
    )

  return (
    <form noValidate onSubmit={handleSubmit(submit)}>
      <PageHeader title="Nueva cuenta" back={{ to: WALLETS_PATH, label: 'Cerrar sin guardar', close: true }}>
        <NameField
          leading={<AppearanceButton value={appearance} onChange={setChosen} />}
          error={errors.name?.message}
          {...register('name')}
        />
      </PageHeader>

      <FormBody>
        <div>
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <PillGroup label="Tipo de cuenta" options={WALLET_TYPES} value={field.value} onChange={field.onChange} />
            )}
          />
          <p className="mt-2 text-nota text-tinta-suave">
            {isSavings ? 'Para el dinero que guardas.' : 'Para el dinero con el que pagas.'} Luego no se puede cambiar.
          </p>
        </div>

        {isSavings && (
          <Controller
            control={control}
            name="purpose"
            render={({ field }) => (
              <PurposeField value={field.value} onChange={field.onChange} error={errors.purpose?.message} />
            )}
          />
        )}

        <div>
          <label htmlFor={amountId} className="mb-2 block font-bold">
            ¿Cuánto hay hoy?
          </label>
          <div className="flex h-16 items-center rounded-[1.375rem] border-2 border-borde pr-2 pl-4.5 text-[2.125rem] font-extrabold tracking-tight transition-colors hover:border-tinta-suave has-aria-invalid:border-exceso">
            <span aria-hidden="true">{currencySymbol(currencyCode)}</span>
            <input
              id={amountId}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              aria-invalid={!!errors.amount}
              aria-describedby={errors.amount ? `${amountId}-error` : undefined}
              className="min-w-0 flex-1 bg-transparent placeholder:opacity-40 focus-visible:outline-none"
              {...register('amount', {
                onBlur: (event) => {
                  const amount = parseMoney(event.target.value)
                  if (amount !== null) setValue('amount', formatMoney(amount))
                },
              })}
            />
            <span className="relative text-cuerpo font-semibold tracking-normal">
              <select
                aria-label="Moneda"
                className="h-11 cursor-pointer appearance-none rounded-full bg-patina-clara pr-9 pl-4"
                {...register('currencyCode')}
              >
                <option>USD</option>
                <option>EUR</option>
              </select>
              <ChevronDown
                aria-hidden="true"
                size={18}
                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
              />
            </span>
          </div>
          {errors.amount && (
            <p id={`${amountId}-error`} className="mt-1.5 text-nota font-semibold text-exceso">
              {errors.amount.message}
            </p>
          )}
        </div>

        <div>
          <p aria-hidden="true" className="mb-2 font-bold">
            ¿Desde cuándo la usas aquí?
          </p>
          <Controller
            control={control}
            name="openedOn"
            render={({ field }) => (
              <DateField
                label="¿Desde cuándo la usas aquí?"
                value={field.value}
                onChange={field.onChange}
                max={today()}
              />
            )}
          />
        </div>

        {!isSavings && (
          <SwitchField
            label="Puede quedar en negativo"
            hint="Actívalo si tu banco te da sobregiro."
            {...register('allowNegative')}
          />
        )}
      </FormBody>

      <FormFooter>
        <FormError error={error} />
        <Button type="submit" variant="principal" size="lg" className="h-14.5 w-full" disabled={isPending}>
          Crear cuenta
        </Button>
      </FormFooter>
    </form>
  )
}
