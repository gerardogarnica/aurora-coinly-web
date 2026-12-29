import { useEffect } from 'react'
import { useAuthStore } from '@/app/store/auth.store'
import { useProfile } from '@/features/profile/hooks/use-profile'
import { toAuthUser } from '../to-auth-user'

/**
 * Keeps the stored person up to date: it is saved at sign-in, and their name can change later on
 * another device. Mount it once, inside the app shell.
 */
export function useSyncUser() {
  const { data: profile } = useProfile()
  const setUser = useAuthStore((state) => state.setUser)

  useEffect(() => {
    // Never starts a session: after logging out, an old profile may still arrive.
    if (profile && useAuthStore.getState().user) setUser(toAuthUser(profile))
  }, [profile, setUser])
}
