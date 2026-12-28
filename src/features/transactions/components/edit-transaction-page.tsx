import { useState } from 'react'
import { X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TRANSACTIONS_PATH } from '@/app/layout/nav-items'
import { IconLink } from '@/components/ui/icon-button'
import { transactionPath } from '../constants/paths'
import type { FormOptions } from '../hooks/use-form-options'
import { useTransactionMutation } from '../hooks/use-transactions'
import { draftFrom, type Stage } from '../lib/draft'
import { updateTransaction, type Transaction, type TransactionUpdate } from '../services/transactions.service'
import { FormOptionsGate } from './form-options-gate'
import { TransactionForm } from './transaction-form'
import { TransactionGate } from './transaction-gate'

/** Everything can change until it is paid; then, only what moves no money. */
export function EditTransactionPage() {
  return (
    <TransactionGate title="Editar" allows={['Planned', 'Pending', 'Paid']}>
      {(transaction) => (
        <FormOptionsGate title="Editar" closeTo={TRANSACTIONS_PATH}>
          {(options) => <EditForm key={transaction.transactionId} transaction={transaction} options={options} />}
        </FormOptionsGate>
      )}
    </TransactionGate>
  )
}

function EditForm({ transaction, options }: { transaction: Transaction; options: FormOptions }) {
  const navigate = useNavigate()
  const { search } = useLocation()
  const back = { pathname: transactionPath(transaction.transactionId), search }
  const [draft, setDraft] = useState(() => draftFrom(transaction))
  const { mutate, isPending, error } = useTransactionMutation(
    (changes: TransactionUpdate) => updateTransaction(transaction.transactionId, changes),
    () => navigate(back, { replace: true }),
  )

  return (
    <TransactionForm
      type={transaction.type}
      stage={transaction.status as Stage}
      current={transaction}
      options={options}
      draft={draft}
      onChange={(changes) => setDraft((current) => ({ ...current, ...changes }))}
      top={
        <>
          <IconLink to={back} icon={X} label="Cerrar sin guardar" className="-ml-3" />
          <h1 className="text-xl font-bold">Editar {transaction.type === 'Income' ? 'ingreso' : 'gasto'}</h1>
        </>
      }
      submitLabel="Guardar cambios"
      onSubmit={({ subcategoryId, paymentMethodId, walletId, description, transactionDate, currencyCode, amount, notes }) =>
        mutate({ subcategoryId, paymentMethodId, walletId, description, transactionDate, currencyCode, amount, notes })
      }
      isPending={isPending}
      error={error}
    />
  )
}
