import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, expect, it, vi } from 'vitest'
import { queryClient } from '@/shared/api/query-client'
import { queryKeys } from '@/shared/api/query-keys'
import { openApp, openSignedIn } from '@/test/app'
import { apiUrl, server } from '@/test/msw-server'

const CATEGORY = {
  categoryId: 'c1',
  name: 'Vivienda',
  type: 'Expense',
  icon: 'home',
  color: '#8E8CF0',
  notes: null,
  isArchived: false,
  subcategories: [],
}

const categoriesAre = (answer: () => Response) => server.use(http.get(apiUrl('/categories'), answer))
const serverFails = () => HttpResponse.json({}, { status: 503 })

afterEach(() => {
  vi.restoreAllMocks()
})

it('names the tab after the screen and moves the focus to it', async () => {
  categoriesAre(() => HttpResponse.json([CATEGORY]))
  openSignedIn('/perfil')
  await waitFor(() => expect(document.title).toContain('Tu perfil · Coinly'))

  const link = within(screen.getAllByRole('navigation', { name: 'Principal' })[0]).getByRole('link', { name: 'Categorías' })
  link.focus()
  fireEvent.click(link)

  await waitFor(() => expect(screen.getByRole('main', { name: 'Categorías' })).toHaveFocus())
  expect(document.title).toContain('Categorías · Coinly')
})

it('names the sign in screen too', async () => {
  openApp('/acceso')
  await waitFor(() => expect(document.title).toContain('Entrar · Coinly'))
})

it('skips the menu', async () => {
  openSignedIn('/perfil')
  fireEvent.click(await screen.findByRole('link', { name: 'Saltar al contenido' }))
  expect(screen.getByRole('main')).toHaveFocus()
})

it('says that there is no connection instead of loading forever', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  act(() => void window.dispatchEvent(new Event('offline')))
  categoriesAre(() => HttpResponse.error())
  openSignedIn('/categorias')

  expect(await screen.findByText(/No pudimos conectar con Coinly/)).toBeInTheDocument()
  act(() => void window.dispatchEvent(new Event('online')))
})

it('keeps the title and the way out of a form that could not load', async () => {
  categoriesAre(serverFails)
  openSignedIn('/categorias/c1/editar')

  expect(await screen.findByText('No pudimos cargar la categoría')).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Editar categoría' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Cerrar' })).toHaveAttribute('href', '/categorias/c1')
})

it('keeps what it had when an update fails, and says it may be old', async () => {
  categoriesAre(() => HttpResponse.json([CATEGORY]))
  openSignedIn('/categorias')
  expect((await screen.findAllByText('Vivienda')).length).toBeGreaterThan(0)

  categoriesAre(serverFails)
  await act(() => queryClient.invalidateQueries({ queryKey: queryKeys.categories() }))

  expect(await screen.findByText(/No pudimos actualizar tus datos/)).toBeInTheDocument()
  expect(screen.getAllByText('Vivienda').length).toBeGreaterThan(0)
})
