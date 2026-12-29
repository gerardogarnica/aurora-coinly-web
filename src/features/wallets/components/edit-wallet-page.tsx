import { useId, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Archive } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { WALLETS_PATH } from '@/app/layout/nav-items'
import { Button } from '@/components/ui/button'
import { SwitchField } from '@/components/ui/switch-field'
import { ConfirmSheet } from '@/shared/components/confirm-sheet'
import { FormError } from '@/shared/components/form-error'
import { FormBody, FormFooter } from '@/shared/components/form-layout'
import { NameField } from '@/shared/components/name-field'
import { PageHeader } from '@/shared/components/page-header'
import { formatMoney } from '@/shared/lib/money'
import type { Appearance } from '../constants/appearance'
import { walletPath } from '../constants/paths'
import { useMethods, useWalletMutation } from '../hooks/use-wallets'
import { getMethodNames } from '../lib/method-names'
import { walletUpdateSchema, type WalletUpdateForm } from '../schemas/wallet.schema'
import { archiveWallet, updateWallet, type Wallet } from '../services/wallets.service'
import { AppearanceButton } from './appearance-button'
import { PurposeField } from './purpose-field'
import { WalletGate } from './wallet-gate'

export function EditWalletPage() {
  return <WalletGate title="Editar cuenta">{(wallet) => <EditWalletForm key={wallet.walletId} wallet={wallet} />}</WalletGate>
}

function EditWalletForm({ wallet }: { wallet: Wallet }) {
  const navigate = useNavigate()
  const notesId = useId()
  const backTo = walletPath(wallet.walletId)
  const isSavings = wallet.type === 'Savings'
  const [appearance, setAppearance] = useState<Appearance>({ icon: wallet.icon, color: wallet.color })
  const update = useWalletMutation(({ name, purpose, allowNegative, notes }: WalletUpdateForm) =>
    updateWallet(wallet.walletId, { ...appearance, name, purpose, allowNegative, notes: notes || null }),
  )
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<WalletUpdateForm>({
    resolver: zodResolver(walletUpdateSchema),
    defaultValues: {
      name: wallet.name,
      type: wallet.type,
      purpose: wallet.purpose,
      allowNegative: wallet.allowNegative,
      notes: wallet.notes ?? '',
    },
  })

  return (
    <>
      <form
        noValidate
        onSubmit={handleSubmit((values) =>
          update.mutate(values, { onSuccess: () => navigate(backTo, { replace: true }) }),
        )}
      >
        <PageHeader title="Editar cuenta" back={{ to: backTo, label: 'Cerrar sin guardar', close: true }}>
          <NameField
            leading={<AppearanceButton value={appearance} onChange={setAppearance} />}
            error={errors.name?.message}
            {...register('name')}
          />
        </PageHeader>

        <FormBody>
          {isSavings ? (
            <Controller
              control={control}
              name="purpose"
              render={({ field }) => (
                <>
                  <PurposeField value={field.value} onChange={field.onChange} error={errors.purpose?.message} />
                  {/* UpdateWalletHandler.cs: from then on, the annual goals say how much goes here. */}
                  {field.value === 'OccasionalExpenses' && wallet.purpose !== 'OccasionalExpenses' && (
                    <p className="rounded-3xl bg-patina-clara px-5 py-3">
                      Si tiene un aporte mensual, dejará de contar desde este mes: lo que guardes aquí saldrá de tus
                      metas anuales.
                    </p>
                  )}
                </>
              )}
            />
          ) : (
            <SwitchField
              label="Puede quedar en negativo"
              hint="Actívalo si tu banco te da sobregiro."
              {...register('allowNegative')}
            />
          )}
          <div>
            <label htmlFor={notesId} className="mb-2 block font-bold">
              Nota
            </label>
            <textarea
              id={notesId}
              rows={2}
              aria-invalid={!!errors.notes}
              className="field-sizing-content min-h-18 w-full resize-none rounded-[1.375rem] border-2 border-borde px-5 py-3 transition-colors hover:border-tinta-suave aria-invalid:border-exceso"
              {...register('notes')}
            />
            {errors.notes && <p className="text-nota font-semibold text-exceso">{errors.notes.message}</p>}
          </div>
          <ArchiveWallet wallet={wallet} />
        </FormBody>

        <FormFooter>
          <FormError error={update.error} />
          <Button type="submit" variant="principal" size="lg" className="h-14.5 w-full" disabled={update.isPending}>
            Guardar cambios
          </Button>
        </FormFooter>
      </form>
    </>
  )
}

/** Archives the wallet or says what has to happen first, instead of letting the API refuse. */
function ArchiveWallet({ wallet }: { wallet: Wallet }) {
  const navigate = useNavigate()
  const { data: methods = [] } = useMethods()
  const [isConfirming, setIsConfirming] = useState(false)
  const archive = useWalletMutation(() => archiveWallet(wallet.walletId))
  const payingMethods = getMethodNames(wallet, methods)

  return (
    <section aria-labelledby="archive-title" className="border-t-2 border-patina-clara pt-4.5">
      <h2 id="archive-title" className="font-bold">
        Archivar la cuenta
      </h2>
      {wallet.canArchive ? (
        <>
          <p className="mt-1 mb-2.5 text-base">Su historial se conserva y puedes reactivarla después.</p>
          <Button className="w-full" onClick={() => setIsConfirming(true)}>
            <Archive aria-hidden="true" size={18} />
            Archivar cuenta
          </Button>
        </>
      ) : (
        <>
          <p className="mt-1 mb-2 text-base">Para archivarla falta:</p>
          <ul>
            {wallet.balance !== 0 && (
              <Requirement title="El saldo debe quedar en 0" detail={`Hay ${formatMoney(wallet.balance)}`} />
            )}
            {payingMethods && (
              <Requirement title="Ningún método debe pagar con ella" detail={`Sale de aquí: ${payingMethods}`} />
            )}
          </ul>
        </>
      )}
      <ConfirmSheet
        title={`¿Archivar ${wallet.name}?`}
        description={
          wallet.type === 'Savings'
            ? 'Dejará de aparecer al transferir. Si tiene un aporte mensual, este será su último mes.'
            : 'Dejará de aparecer al transferir y al crear un método de pago.'
        }
        confirmLabel="Archivar"
        open={isConfirming}
        onClose={() => {
          setIsConfirming(false)
          archive.reset()
        }}
        onConfirm={() => archive.mutate(undefined, { onSuccess: () => navigate(WALLETS_PATH, { replace: true }) })}
        isPending={archive.isPending}
        error={archive.error}
      />
    </section>
  )
}

function Requirement({ title, detail }: { title: string; detail: string }) {
  return (
    <li className="flex min-h-13 items-center gap-3">
      <span aria-hidden="true" className="size-6.5 shrink-0 rounded-full border-2 border-dashed border-tinta" />
      <span className="leading-tight">
        <span className="block font-semibold">{title}</span>
        <span className="text-nota text-tinta-suave">{detail}</span>
      </span>
    </li>
  )
}
