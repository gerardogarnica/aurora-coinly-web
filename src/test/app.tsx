import { render } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AppProviders } from '@/app/providers/app-providers'
import { routes } from '@/app/router/routes'
import { useAuthStore } from '@/app/store/auth.store'
import { ACCESS_TOKEN_KEY } from '@/shared/api/api-client'
import { apiUrl, server } from './msw-server'

export const PROFILE = {
  userId: 'u1',
  firstName: 'Ana',
  lastName: 'Paz',
  fullName: 'Ana Paz',
  initials: 'AP',
  email: 'ana@example.com',
  isActive: true,
  roles: [],
  createdOnUtc: '2026-01-01T00:00:00Z',
  updatedOnUtc: null,
}

/** The whole app at an address, as a person would open it. `setup.ts` clears it afterwards. */
export function openApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

/** The same, already signed in. */
export function openSignedIn(path: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, 'access')
  useAuthStore.setState({
    user: { id: 'u1', firstName: 'Ana', fullName: 'Ana Paz', initials: 'AP', email: PROFILE.email },
  })
  server.use(http.get(apiUrl('/users/me'), () => HttpResponse.json(PROFILE)))
  return openApp(path)
}

/** An error as the API sends it. */
export function apiError(status: number, code: string) {
  return HttpResponse.json({ title: `The result of the request is a ${code} failure` }, { status })
}
