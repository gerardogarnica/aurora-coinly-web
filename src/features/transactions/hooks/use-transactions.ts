import { hashKey, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/api/query-keys'
import {
  getMonthTransactions,
  getOverduePlans,
  getPendingTransactions,
  getRecentTransactions,
  getTransaction,
  getUpcomingPlans,
  getYearTransactions,
  type Transaction,
} from '../services/transactions.service'

/** Everything of a month except the voided ones. The screens filter what they show. */
export function useMonthTransactions(month: string) {
  return useQuery({ queryKey: queryKeys.monthTransactions(month), queryFn: () => getMonthTransactions(month) })
}

export function useVoidedTransactions(month: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.voidedTransactions(month),
    queryFn: () => getMonthTransactions(month, 'Voided'),
    enabled,
  })
}

export function useOverduePlans(enabled: boolean) {
  return useQuery({ queryKey: queryKeys.overduePlans(), queryFn: getOverduePlans, enabled })
}

export function useUpcomingPlans() {
  return useQuery({ queryKey: queryKeys.upcomingPlans(), queryFn: getUpcomingPlans })
}

export function usePendingTransactions() {
  return useQuery({ queryKey: queryKeys.pendingTransactions(), queryFn: getPendingTransactions })
}

export function useRecentTransactions() {
  return useQuery({ queryKey: queryKeys.recentTransactions(), queryFn: getRecentTransactions })
}

export function useYearTransactions(year: string) {
  return useQuery({ queryKey: queryKeys.yearTransactions(year), queryFn: () => getYearTransactions(year) })
}

/** `known` is the same one from a list, to show while the latest arrives. */
export function useTransaction(id: string, known?: Transaction) {
  return useQuery({
    queryKey: queryKeys.transaction(id),
    queryFn: () => getTransaction(id),
    enabled: id !== '',
    placeholderData: known,
  })
}

/**
 * A change to the transactions, which also moves the balances and the plan. It stays pending until the screen
 * shows it. To leave the screen, use `onDone`: it runs before the reload, which could take this very
 * screen away, and a callback given to `mutate` would go with it.
 */
export function useTransactionMutation<Variables = void, Result = void>(
  mutationFn: (variables: Variables) => Promise<Result>,
  onDone?: (variables: Variables) => void,
  /** The transaction it deletes: its own screen is still there for a moment and would ask for it. */
  deletedId?: string,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: (_, variables) => {
      onDone?.(variables)
      const deleted = deletedId && hashKey(queryKeys.transaction(deletedId))
      return Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.transactions(),
          predicate: ({ queryHash }) => queryHash !== deleted,
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.wallets() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.plan() }),
      ])
    },
  })
}
