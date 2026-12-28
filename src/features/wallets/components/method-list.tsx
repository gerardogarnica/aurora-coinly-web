import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'
import { FormError } from '@/shared/components/form-error'
import { NEW_METHOD_PATH } from '../constants/paths'
import { useWalletMutation } from '../hooks/use-wallets'
import { describeMethod } from '../lib/describe-method'
import { reactivateMethod, type PaymentMethod } from '../services/methods.service'
import { CreditDues } from './credit-dues'
import { MethodItem } from './method-item'

/** The credit methods with what they owe, and then the ones that pay at once. */
export function MethodList({ methods }: { methods: PaymentMethod[] }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const active = methods.filter((method) => !method.isArchived)
  const credit = active.filter((method) => method.type === 'Credit')
  const immediate = active.filter((method) => method.type === 'Immediate')

  const itemProps = (method: PaymentMethod) => ({
    method,
    isOpen: openId === method.paymentMethodId,
    onToggle: () => setOpenId((id) => (id === method.paymentMethodId ? null : method.paymentMethodId)),
  })

  return (
    <>
      {active.length === 0 && (
        <>
          <p className="py-3 text-tinta-suave">Aún no tienes métodos de pago.</p>
          <Link
            to={NEW_METHOD_PATH}
            className={cn(buttonVariants({ variant: 'principal', size: 'lg' }), 'w-full text-cuerpo lg:hidden')}
          >
            Crear tu primer método
          </Link>
        </>
      )}
      {credit.map((method) => (
        <section key={method.paymentMethodId} aria-label={method.name} className="mb-3">
          <MethodItem {...itemProps(method)} />
          <CreditDues method={method} />
        </section>
      ))}
      {immediate.length > 0 && (
        <section className={cn(credit.length > 0 && 'border-t-2 border-patina-clara pt-3')}>
          <h2 className="text-[1.1875rem] font-bold">De contado</h2>
          {immediate.map((method) => (
            <MethodItem key={method.paymentMethodId} {...itemProps(method)} />
          ))}
        </section>
      )}
      <ArchivedMethods methods={methods.filter((method) => method.isArchived)} />
    </>
  )
}

function ArchivedMethods({ methods }: { methods: PaymentMethod[] }) {
  const reactivate = useWalletMutation(reactivateMethod)
  if (methods.length === 0) return null

  return (
    <details className="group mt-3">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-semibold [&::-webkit-details-marker]:hidden">
        Archivados ({methods.length})
        <ChevronDown aria-hidden="true" size={20} className="transition-transform group-open:rotate-180" />
      </summary>
      <FormError error={reactivate.error} />
      <ul>
        {methods.map((method) => (
          <li key={method.paymentMethodId} className="flex min-h-14.5 items-center gap-3">
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block font-semibold">{method.name}</span>
              <span className="text-nota text-tinta-suave">{describeMethod(method)}</span>
            </span>
            <Button
              aria-label={`Reactivar ${method.name}`}
              disabled={reactivate.isPending}
              onClick={() => reactivate.mutate(method.paymentMethodId)}
            >
              Reactivar
            </Button>
          </li>
        ))}
      </ul>
    </details>
  )
}
