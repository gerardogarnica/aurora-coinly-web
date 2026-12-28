import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/api/query-keys'
import { getCategories } from '../services/categories.service'

/** Every category, archived ones included: the screens filter what they show. */
export function useCategories() {
  return useQuery({ queryKey: queryKeys.categories(), queryFn: getCategories })
}

/** A change to the categories, whose names the transactions and the budgets carry. It stays pending until the list shows it. */
export function useCategoryMutation<Variables = void, Result = void>(
  mutationFn: (variables: Variables) => Promise<Result>,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.categories() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transactions() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.plan() }),
      ]),
  })
}
