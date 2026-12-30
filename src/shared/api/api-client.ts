import { buildLoginPath } from '@/shared/lib/return-to'

// Unset in development, where Vite proxies the API on the app's own origin.
const API_ROOT = `${import.meta.env.VITE_API_BASE_URL ?? ''}/api/v1/coinly`

export const ACCESS_TOKEN_KEY = 'coinly_access_token'
export const REFRESH_TOKEN_KEY = 'coinly_refresh_token'
export const AUTH_STORAGE_KEY = 'coinly_auth'

const LOGIN_PATH = '/auth/login'
const REFRESH_PATH = '/auth/refresh'

// How the refresh endpoint says the refresh token can no longer be used. Only these end the
// session: a 5xx or a dropped connection is transient, and logging out on it would throw the
// person out over a wifi blip or an API restart.
const SESSION_ENDED_STATUSES = [400, 401, 403]

/** The parts of the API's ProblemDetails the app uses. */
interface ProblemBody {
  title?: string
  detail?: string
  errors?: Record<string, string[]>
}

// ApiResponses.cs carries the domain error code only inside the title.
const CODE_IN_TITLE = /^The result of the request is a (\S+) failure$/

export class ApiError extends Error {
  readonly status: number
  /** The API's error code, e.g. `Wallet.InsufficientFunds`. `null` when it sent none. */
  readonly code: string | null

  constructor(status: number, message: string, code: string | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as ProblemBody | null
  const code = body?.title?.match(CODE_IN_TITLE)?.[1] ?? null
  return new ApiError(response.status, body?.detail ?? response.statusText, code)
}

/**
 * Builds an API path, percent-encoding every value as exactly one segment:
 * ``apiPath`/wallets/${id}/history` ``. Ids come from the address bar, so without this a crafted
 * link could send the person's token to another endpoint. `.` and `..` survive
 * `encodeURIComponent` and the URL parser resolves them, so they are refused like a malformed id.
 */
export function apiPath(strings: TemplateStringsArray, ...values: string[]): string {
  return strings.reduce((path, part, i) => path + part + (i < values.length ? encodeSegment(values[i]) : ''), '')
}

function encodeSegment(value: string): string {
  if (value === '' || value === '.' || value === '..') throw new ApiError(404, 'Not found')
  return encodeURIComponent(value)
}

export function storeTokens(tokens: { accessToken: string; refreshToken: string }): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken)
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
}

function endSession(): void {
  clearTokens()
  localStorage.removeItem(AUTH_STORAGE_KEY)
  const { pathname, search, hash } = window.location
  // A full reload, so nothing of this person's data stays in memory.
  window.location.href = buildLoginPath(`${pathname}${search}${hash}`)
}

async function requestNewToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
  if (!refreshToken) {
    endSession()
    return null
  }

  const response = await fetch(`${API_ROOT}${REFRESH_PATH}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })

  if (SESSION_ENDED_STATUSES.includes(response.status)) {
    // Another tab may have used this refresh token first. Its new tokens are valid here too.
    const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY)
    if (accessToken && localStorage.getItem(REFRESH_TOKEN_KEY) !== refreshToken) return accessToken

    endSession()
    return null
  }

  if (!response.ok) throw await toApiError(response)

  const tokens = (await response.json()) as { accessToken: string; refreshToken: string }
  storeTokens(tokens)
  return tokens.accessToken
}

let refreshing: Promise<string | null> | null = null

/** One refresh at a time: requests that fail together wait for the same one. */
function refreshAccessToken(): Promise<string | null> {
  refreshing ??= requestNewToken().finally(() => {
    refreshing = null
  })
  return refreshing
}

/** Calls the API. `path` starts after `/api/v1/coinly`, e.g. `/wallets`. */
export async function apiFetch<T>(path: string, init: RequestInit = {}, isRetry = false): Promise<T> {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY)
  const headers = new Headers(init.headers)
  if (init.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_ROOT}${path}`, { ...init, headers })

  // A 401 from login means wrong credentials, not an expired session: the form shows it.
  if (response.status === 401 && path !== LOGIN_PATH) {
    if (isRetry) {
      endSession()
      throw new ApiError(401, 'Unauthorized')
    }
    if (!(await refreshAccessToken())) throw new ApiError(401, 'Unauthorized')
    return apiFetch<T>(path, init, true)
  }

  if (!response.ok) throw await toApiError(response)

  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}
