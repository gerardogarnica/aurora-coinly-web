import type { AuthUser } from '@/app/store/auth.store'
import type { Profile } from '@/features/profile/services/profile.service'

export function toAuthUser({ userId, firstName, fullName, initials, email }: Profile): AuthUser {
  return { id: userId, firstName, fullName, initials, email }
}
