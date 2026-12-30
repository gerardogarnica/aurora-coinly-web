import { delay, http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiUrl, server } from '@/test/msw-server'
import { ACCESS_TOKEN_KEY, apiFetch, apiPath, AUTH_STORAGE_KEY, REFRESH_TOKEN_KEY } from './api-client'

const WALLETS = [{ walletId: 'w1' }]

function walletsAccepting(validToken: string) {
  server.use(
    http.get(apiUrl('/wallets'), ({ request }) =>
      request.headers.get('Authorization') === `Bearer ${validToken}`
        ? HttpResponse.json(WALLETS)
        : new HttpResponse(null, { status: 401 }),
    ),
  )
}

function refreshAnswering(respond: () => Response | Promise<Response>) {
  const calls = { count: 0 }
  server.use(
    http.post(apiUrl('/auth/refresh'), () => {
      calls.count += 1
      return respond()
    }),
  )
  return calls
}

const newTokens = () => HttpResponse.json({ accessToken: 'new', refreshToken: 'new-refresh' }, { status: 201 })

let location: { pathname: string; search: string; hash: string; href: string }

beforeEach(() => {
  localStorage.setItem(ACCESS_TOKEN_KEY, 'old')
  localStorage.setItem(REFRESH_TOKEN_KEY, 'old-refresh')
  localStorage.setItem(AUTH_STORAGE_KEY, '{}')
  location = { pathname: '/cuentas', search: '', hash: '', href: 'unchanged' }
  vi.stubGlobal('location', location)
})

function expectSessionEnded() {
  expect(localStorage).toHaveLength(0)
  expect(location.href).toBe('/acceso?returnTo=%2Fcuentas')
}

function expectSessionKept() {
  expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('old-refresh')
  expect(localStorage.getItem(AUTH_STORAGE_KEY)).not.toBeNull()
  expect(location.href).toBe('unchanged')
}

describe('apiFetch', () => {
  it('renews an expired token once for all the requests that failed with it', async () => {
    walletsAccepting('new')
    const refresh = refreshAnswering(async () => {
      await delay(20)
      return newTokens()
    })

    await expect(Promise.all([apiFetch('/wallets'), apiFetch('/wallets')])).resolves.toEqual([WALLETS, WALLETS])
    expect(refresh.count).toBe(1)
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('new-refresh')
  })

  it.each([400, 401, 403])('ends the session when the refresh token is refused with %i', async (status) => {
    walletsAccepting('new')
    refreshAnswering(() => new HttpResponse(null, { status }))

    await expect(apiFetch('/wallets')).rejects.toMatchObject({ status: 401 })
    expectSessionEnded()
  })

  it('uses the tokens another tab stored when that tab won the refresh', async () => {
    walletsAccepting('from-other-tab')
    refreshAnswering(() => {
      localStorage.setItem(ACCESS_TOKEN_KEY, 'from-other-tab')
      localStorage.setItem(REFRESH_TOKEN_KEY, 'other-refresh')
      return new HttpResponse(null, { status: 401 })
    })

    await expect(apiFetch('/wallets')).resolves.toEqual(WALLETS)
    expect(location.href).toBe('unchanged')
  })

  it('keeps the session when the refresh fails for a passing reason', async () => {
    walletsAccepting('new')
    refreshAnswering(() => new HttpResponse(null, { status: 429 }))
    await expect(apiFetch('/wallets')).rejects.toMatchObject({ status: 429 })

    refreshAnswering(() => new HttpResponse(null, { status: 503 }))
    await expect(apiFetch('/wallets')).rejects.toMatchObject({ status: 503 })

    refreshAnswering(() => HttpResponse.error())
    await expect(apiFetch('/wallets')).rejects.toBeInstanceOf(TypeError)
    expectSessionKept()
  })

  it('ends the session when the renewed token is refused too', async () => {
    walletsAccepting('never')
    const refresh = refreshAnswering(newTokens)

    await expect(apiFetch('/wallets')).rejects.toMatchObject({ status: 401 })
    expect(refresh.count).toBe(1)
    expectSessionEnded()
  })

  it('reports wrong credentials as such, without touching the session', async () => {
    // The body ApiResponses.cs sends for AuthenticationErrors.InvalidCredentials.
    server.use(
      http.post(apiUrl('/auth/login'), () =>
        HttpResponse.json(
          { title: 'The result of the request is a Auth.InvalidCredentials failure', detail: 'Invalid.' },
          { status: 401 },
        ),
      ),
    )

    await expect(apiFetch('/auth/login', { method: 'POST' })).rejects.toMatchObject({
      status: 401,
      code: 'Auth.InvalidCredentials',
    })
    expectSessionKept()
  })

  it('resolves an answer without a body', async () => {
    server.use(http.put(apiUrl('/users/me'), () => new HttpResponse(null, { status: 202 })))

    await expect(apiFetch('/users/me', { method: 'PUT', body: '{}' })).resolves.toBeUndefined()
  })
})

describe('apiPath', () => {
  it('keeps every value in its own segment', () => {
    expect(apiPath`/wallets/${'../users/me?'}/history`).toBe('/wallets/..%2Fusers%2Fme%3F/history')
  })

  it.each(['', '.', '..'])('refuses %j', (value) => {
    expect(() => apiPath`/wallets/${value}`).toThrow(expect.objectContaining({ status: 404 }))
  })
})

it('calls the API on its own origin when no address is set', async () => {
  vi.stubEnv('VITE_API_BASE_URL', undefined)
  vi.resetModules()
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(Response.json(WALLETS))
  vi.stubGlobal('fetch', fetchMock)

  const { apiFetch: fetchWithoutAddress } = await import('./api-client')
  await fetchWithoutAddress('/wallets')

  expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/coinly/wallets')
  vi.unstubAllEnvs()
})
