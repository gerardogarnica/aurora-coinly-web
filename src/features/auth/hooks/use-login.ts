import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/app/store/auth.store'
import { getProfile } from '@/features/profile/services/profile.service'
import { clearTokens, storeTokens } from '@/shared/api/api-client'
import { queryKeys } from '@/shared/api/query-keys'
import { login, type Credentials } from '../services/auth.service'
import { toAuthUser } from '../to-auth-user'

export function useLogin() {
  const setUser = useAuthStore((state) => state.setUser)
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (credentials: Credentials) => {
      storeTokens(await login(credentials))
      try {
        return await getProfile()
      } catch (error) {
        // Without a profile there is no session, so its tokens can't stay behind.
        clearTokens()
        throw error
      }
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.profile(), profile)
      setUser(toAuthUser(profile))
    },
  })
}
