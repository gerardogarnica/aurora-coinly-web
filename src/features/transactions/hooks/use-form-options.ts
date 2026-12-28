import { useCategories } from '@/features/categories/hooks/use-categories'
import type { Category } from '@/features/categories/services/categories.service'
import { useMethods, useWallets } from '@/features/wallets/hooks/use-wallets'
import type { PaymentMethod } from '@/features/wallets/services/methods.service'
import type { Wallet } from '@/features/wallets/services/wallets.service'
import type { Transaction } from '../services/transactions.service'
import { useRecentTransactions } from './use-transactions'

/** What a transaction can be made of. Archived ones included: an old transaction can still use them. */
export interface FormOptions {
  categories: Category[]
  methods: PaymentMethod[]
  wallets: Wallet[]
  /** The last weeks, the oldest first. */
  recent: Transaction[]
}

export function useFormOptions() {
  const categories = useCategories()
  const methods = useMethods()
  const wallets = useWallets()
  // Only for the order of the categories: if it fails, they come in the usual one.
  const recent = useRecentTransactions()

  const options: FormOptions | null =
    categories.data && methods.data && wallets.data && !recent.isPending
      ? {
          categories: categories.data,
          methods: methods.data,
          wallets: wallets.data,
          recent: recent.data ?? [],
        }
      : null

  return { options, failed: [categories, methods, wallets].find((query) => query.isError && !query.data) }
}
