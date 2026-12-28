import { apiFetch } from '@/shared/api/api-client'
import type { ApiShape } from '@/shared/api/api-shape'

export type Credentials = ApiShape<'LoginRequest'>
export type Tokens = ApiShape<'IdentityToken'>

export function login(credentials: Credentials): Promise<Tokens> {
  return apiFetch<Tokens>('/auth/login', { method: 'POST', body: JSON.stringify(credentials) })
}
