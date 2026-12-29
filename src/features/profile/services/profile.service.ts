import { apiFetch } from '@/shared/api/api-client'
import type { ApiShape } from '@/shared/api/api-shape'

export type Profile = ApiShape<'UserProfileResponse', 'updatedOnUtc'>

export function getProfile(): Promise<Profile> {
  return apiFetch<Profile>('/users/me')
}
