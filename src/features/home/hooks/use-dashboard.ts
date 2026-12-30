import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/api/query-keys'
import { today } from '@/shared/lib/dates'
import { getDashboard } from '../services/dashboard.service'

export function useDashboard() {
  const day = today()
  return useQuery({ queryKey: queryKeys.dashboard(day), queryFn: () => getDashboard(day) })
}
