import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/api/query-keys'
import {
  getAnnualGoal,
  getAnnualGoals,
  getBudget,
  getBudgets,
  getContributions,
  getExpectedIncomes,
  getMonthlyPlan,
} from '../services/plan.service'

/** The month in each currency. Months are `2026-12` and years `2026`. */
export function useMonthlyPlan(month: string) {
  return useQuery({ queryKey: queryKeys.monthlyPlan(month), queryFn: () => getMonthlyPlan(month) })
}

export function useBudgets(month: string) {
  return useQuery({ queryKey: queryKeys.budgets(month), queryFn: () => getBudgets(month) })
}

export function useBudget(id: string, month: string) {
  return useQuery({ queryKey: queryKeys.budget(id, month), queryFn: () => getBudget(id, month) })
}

export function useAnnualGoals(year: string) {
  return useQuery({ queryKey: queryKeys.annualGoals(year), queryFn: () => getAnnualGoals(year) })
}

export function useAnnualGoal(id: string, year: string) {
  return useQuery({ queryKey: queryKeys.annualGoal(id, year), queryFn: () => getAnnualGoal(id, year) })
}

export function useContributions(month: string) {
  return useQuery({ queryKey: queryKeys.contributions(month), queryFn: () => getContributions(month) })
}

export function useExpectedIncomes(month: string) {
  return useQuery({ queryKey: queryKeys.expectedIncomes(month), queryFn: () => getExpectedIncomes(month) })
}

/**
 * A change to the plan. `onDone` leaves the form before the lists reload. It also reloads after a
 * failure: a form can send two changes, and the first one may have gone through.
 */
export function usePlanMutation<Variables = void>(
  mutationFn: (variables: Variables) => Promise<void>,
  onDone: (variables: Variables) => void,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: (_, variables) => onDone(variables),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.planLists() }),
        // Not now: the form being left would ask for something that may no longer exist.
        queryClient.invalidateQueries({ queryKey: queryKeys.planDetails(), refetchType: 'none' }),
        // The type of an expense belongs to its subcategory.
        queryClient.invalidateQueries({ queryKey: queryKeys.categories() }),
      ]),
  })
}
