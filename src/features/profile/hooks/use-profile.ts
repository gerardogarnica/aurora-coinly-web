import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/api/query-keys'
import { getProfile } from '../services/profile.service'

export function useProfile() {
  return useQuery({ queryKey: queryKeys.profile(), queryFn: getProfile })
}
