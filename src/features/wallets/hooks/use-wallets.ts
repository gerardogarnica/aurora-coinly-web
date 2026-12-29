import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/api/query-keys'
import { getMethods } from '../services/methods.service'
import { getWalletHistory, getWallets } from '../services/wallets.service'

/** Every wallet, archived ones included: the screens filter what they show. */
export function useWallets() {
  return useQuery({ queryKey: queryKeys.wallets(), queryFn: getWallets })
}

export function useWalletHistory(id: string, month: string) {
  return useQuery({ queryKey: queryKeys.walletHistory(id, month), queryFn: () => getWalletHistory(id, month) })
}

/** Every payment method, archived ones included. */
export function useMethods() {
  return useQuery({ queryKey: queryKeys.methods(), queryFn: getMethods })
}

/**
 * A change to the wallets or the methods. It stays pending until the screens show it. Transactions
 * carry the names of both, and what goes into the savings counts in the plan.
 */
export function useWalletMutation<Variables = void, Result = void>(
  mutationFn: (variables: Variables) => Promise<Result>,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.wallets() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.methods() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transactions() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.plan() }),
      ]),
  })
}
