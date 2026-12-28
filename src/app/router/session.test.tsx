import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { AppProviders } from '@/app/providers/app-providers'
import { useAuthStore } from '@/app/store/auth.store'
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '@/shared/api/api-client'
import { queryClient } from '@/shared/api/query-client'
import { apiUrl, server } from '@/test/msw-server'
import { routes } from './routes'

const PROFILE = {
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

afterEach(() => {
  useAuthStore.setState({ user: null })
  queryClient.clear()
})

function openApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

function signIn() {
  fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'ana@example.com' } })
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'secret' } })
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
}

function apiAcceptsLogin() {
  server.use(
    http.post(apiUrl('/auth/login'), () =>
      HttpResponse.json({ accessToken: 'access', refreshToken: 'refresh' }, { status: 201 }),
    ),
  )
}

it('asks to sign in, returns to the requested page and signs out', async () => {
  apiAcceptsLogin()
  server.use(http.get(apiUrl('/users/me'), () => HttpResponse.json(PROFILE)))
  const router = openApp('/cuentas')

  await screen.findByRole('heading', { name: 'Entra a tu cuenta' })
  signIn()

  await screen.findByRole('heading', { name: 'Cuentas' })
  expect(router.state.location.pathname).toBe('/cuentas')
  expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('access')

  fireEvent.click(screen.getAllByRole('link', { name: 'Tu perfil' })[0])
  await screen.findByRole('heading', { name: 'Ana Paz' })
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

  await screen.findByRole('heading', { name: 'Entra a tu cuenta' })
  expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull()
  expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
})

it('explains what is missing before calling the API', async () => {
  openApp('/acceso')
  fireEvent.click(await screen.findByRole('button', { name: 'Entrar' }))

  await screen.findByText('Escribe tu correo')
  expect(screen.getByText('Escribe tu contraseña')).toBeInTheDocument()
  expect(screen.getByLabelText('Correo')).toBeInvalid()
})

it('says when the credentials are wrong and keeps what was typed', async () => {
  server.use(
    http.post(apiUrl('/auth/login'), () =>
      HttpResponse.json(
        { title: 'The result of the request is a Auth.InvalidCredentials failure' },
        { status: 401 },
      ),
    ),
  )
  openApp('/acceso')
  await screen.findByRole('heading', { name: 'Entra a tu cuenta' })
  signIn()

  expect(await screen.findByRole('alert')).toHaveTextContent('El correo o la contraseña no son correctos.')
  expect(screen.getByLabelText('Correo')).toHaveValue('ana@example.com')
})

it('leaves no half-open session when the profile fails', async () => {
  apiAcceptsLogin()
  server.use(http.get(apiUrl('/users/me'), () => new HttpResponse(null, { status: 500 })))
  openApp('/acceso')
  await screen.findByRole('heading', { name: 'Entra a tu cuenta' })
  signIn()

  await screen.findByRole('alert')
  await waitFor(() => expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull())
  expect(useAuthStore.getState().user).toBeNull()
})
