import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, it } from 'vitest'
import { apiError, openSignedIn } from '@/test/app'
import { apiUrl, server } from '@/test/msw-server'
import type { Category, Subcategory } from './services/categories.service'

const subcategory = (id: string, name: string, extra: Partial<Subcategory> = {}): Subcategory => ({
  subcategoryId: id,
  name,
  budgetType: 'Variable',
  isArchived: false,
  ...extra,
})

const category = (id: string, name: string, extra: Partial<Category> = {}): Category => ({
  categoryId: id,
  name,
  type: 'Expense',
  icon: 'shopping-cart',
  color: '#22C55E',
  notes: null,
  isArchived: false,
  subcategories: [],
  ...extra,
})

const FOOD = category('food', 'Víveres', {
  notes: 'Lo de la casa',
  subcategories: [
    subcategory('shops', 'Tiendas'),
    subcategory('market', 'Supermercado'),
    subcategory('old', 'Mercado viejo', { isArchived: true }),
  ],
})
const HOME = category('home', 'Vivienda')
const SALARY = category('salary', 'Sueldo', { type: 'Income' })
const GONE = category('gone', 'Mascotas', { isArchived: true })
const ALL = [GONE, SALARY, FOOD, HOME]

/** Answers with what `categories` holds at that moment, as the API does after a change. */
function apiHas(categories: Category[]) {
  server.use(http.get(apiUrl('/categories'), () => HttpResponse.json(categories)))
}

/** Declares a write and collects what it receives. */
function apiAccepts(method: 'post' | 'put', path: string, onRequest?: () => void, response: unknown = null) {
  const bodies: unknown[] = []
  server.use(
    http[method](apiUrl(path), async ({ request }) => {
      const text = await request.text()
      bodies.push(text && JSON.parse(text))
      onRequest?.()
      return response === null ? new HttpResponse(null, { status: 202 }) : HttpResponse.json(response, { status: 201 })
    }),
  )
  return bodies
}

const button = (name: string | RegExp) => screen.findByRole('button', { name })
const openActions = async (name: string) => fireEvent.click(await button(`Acciones de ${name}`))

it('lists the active categories of one type at a time', async () => {
  apiHas(ALL)
  const router = openSignedIn('/categorias')
  const list = await screen.findByRole('region', { name: 'Tus categorías' })

  expect(within(list).getByRole('link', { name: /Víveres.*2 subcategorías/ })).toBeInTheDocument()
  expect(within(list).queryByText('Sueldo')).not.toBeInTheDocument()
  expect(within(list).queryByText('Mascotas')).not.toBeInTheDocument()
  expect(await button('Gasto (2)')).toHaveAttribute('aria-pressed', 'true')

  fireEvent.click(await button('Ingreso (1)'))
  expect(within(await screen.findByRole('region', { name: 'Tus categorías' })).getByText('Sueldo')).toBeInTheDocument()
  expect(router.state.location.search).toBe('?tipo=ingreso')
})

it('explains a failed load and tries again', async () => {
  server.use(http.get(apiUrl('/categories'), () => apiError(400, 'Some.Error'), { once: true }))
  openSignedIn('/categorias')
  await screen.findByText('No pudimos cargar tus categorías')

  apiHas(ALL)
  fireEvent.click(await button('Reintentar'))
  await screen.findByRole('region', { name: 'Tus categorías' })
})

it('offers the catalog to someone with no categories', async () => {
  const categories: Category[] = []
  apiHas(categories)
  apiAccepts('post', '/categories/catalog', () => categories.push(FOOD, SALARY))
  openSignedIn('/categorias')

  fireEvent.click(await button('Usar el catálogo sugerido'))
  await screen.findByRole('region', { name: 'Tus categorías' })
})

it('creates a category with its subcategories and opens it', async () => {
  const categories = [FOOD]
  const pets = category('pets', 'Perros')
  apiHas(categories)
  const bodies = apiAccepts('post', '/categories', () => categories.push(pets), 'pets')
  const router = openSignedIn('/categorias/nueva')

  fireEvent.click(await button('Crear categoría'))
  await screen.findByText('Escribe un nombre')
  expect(bodies).toHaveLength(0)

  fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: ' Perros ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Azul' }))
  fireEvent.click(screen.getByRole('button', { name: 'Hoja' }))

  const addSubcategory = async (name: string) => {
    fireEvent.click(await button('Agregar'))
    const sheet = await screen.findByRole('dialog', { name: 'Nueva subcategoría' })
    fireEvent.change(within(sheet).getByLabelText('Nombre'), { target: { value: name } })
    fireEvent.click(within(sheet).getByRole('button', { name: 'Fijo' }))
    fireEvent.click(within(sheet).getByRole('button', { name: 'Agregar' }))
    return sheet
  }
  await addSubcategory('Comida')
  await button('Quitar Comida')
  // Adding one must not send the form it belongs to.
  expect(bodies).toHaveLength(0)

  const sheet = await addSubcategory('comida')
  await within(sheet).findByText('Ya agregaste una con ese nombre')
  fireEvent.click(within(sheet).getByRole('button', { name: 'Cerrar' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

  fireEvent.click(await button('Crear categoría'))
  await waitFor(() => expect(router.state.location.pathname).toBe('/categorias/pets'))
  expect(bodies).toEqual([
    {
      name: 'Perros',
      type: 'Expense',
      icon: 'leaf',
      color: '#3B82F6',
      notes: null,
      subcategories: [{ name: 'Comida', budgetType: 'Fixed' }],
    },
  ])
})

it('says when the name is taken and keeps what was typed', async () => {
  apiHas([FOOD])
  server.use(http.post(apiUrl('/categories'), () => apiError(409, 'Category.NameAlreadyExists')))
  openSignedIn('/categorias/nueva')

  fireEvent.change(await screen.findByLabelText('Nombre'), { target: { value: 'Víveres' } })
  fireEvent.click(await button('Crear categoría'))

  expect(await screen.findByRole('alert')).toHaveTextContent('Ya tienes una categoría con ese nombre.')
  expect(screen.getByLabelText('Nombre')).toHaveValue('Víveres')
})

it('edits a category without losing its notes', async () => {
  apiHas(ALL)
  const bodies = apiAccepts('put', '/categories/food')
  const router = openSignedIn('/categorias/food/editar')

  fireEvent.change(await screen.findByLabelText('Nombre'), { target: { value: 'Comida' } })
  fireEvent.click(await button('Guardar cambios'))

  await waitFor(() => expect(router.state.location.pathname).toBe('/categorias/food'))
  expect(bodies).toEqual([{ name: 'Comida', icon: 'shopping-cart', color: '#22C55E', notes: 'Lo de la casa' }])
})

it('adds a subcategory with its type of expense', async () => {
  apiHas(ALL)
  const bodies = apiAccepts('post', '/categories/food/subcategories')
  openSignedIn('/categorias/food')

  const input = await screen.findByLabelText('Nombre de la nueva subcategoría')
  fireEvent.change(input, { target: { value: 'Feria' } })
  fireEvent.click(await button('Ocasional'))
  fireEvent.click(await button('Agregar'))

  await waitFor(() => expect(input).toHaveValue(''))
  expect(bodies).toEqual([{ name: 'Feria', budgetType: 'Occasional' }])
})

it('sends no type of expense for an income', async () => {
  apiHas(ALL)
  const bodies = apiAccepts('post', '/categories/salary/subcategories')
  openSignedIn('/categorias/salary')

  fireEvent.change(await screen.findByLabelText('Nombre de la nueva subcategoría'), { target: { value: 'Bono' } })
  expect(screen.queryByRole('group', { name: 'Tipo de gasto' })).not.toBeInTheDocument()
  fireEvent.click(await button('Agregar'))

  await waitFor(() => expect(bodies).toEqual([{ name: 'Bono', budgetType: null }]))
})

it('warns that changing the type can end a budget', async () => {
  apiHas(ALL)
  const bodies = apiAccepts('put', '/categories/food/subcategories/shops')
  openSignedIn('/categorias/food')

  await openActions('Tiendas')
  fireEvent.click(await button('Editar'))
  const sheet = await screen.findByRole('dialog', { name: 'Editar subcategoría' })

  fireEvent.click(within(sheet).getByRole('button', { name: 'Fijo' }))
  expect(within(sheet).queryByText(/dejará de contar/)).not.toBeInTheDocument()
  fireEvent.click(within(sheet).getByRole('button', { name: 'Ocasional' }))
  await within(sheet).findByText(/presupuesto mensual, dejará de contar/)

  fireEvent.click(within(sheet).getByRole('button', { name: 'Guardar' }))
  await waitFor(() => expect(bodies).toEqual([{ name: 'Tiendas', budgetType: 'Occasional' }]))
})

it('moves a subcategory only to active categories of the same type', async () => {
  apiHas(ALL)
  const bodies = apiAccepts('put', '/categories/food/subcategories/shops/move')
  openSignedIn('/categorias/food')

  await openActions('Tiendas')
  fireEvent.click(await button('Mover'))
  const sheet = await screen.findByRole('dialog', { name: 'Mover Tiendas' })
  expect(within(sheet).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Vivienda'])

  fireEvent.click(within(sheet).getByRole('button', { name: 'Vivienda' }))
  await waitFor(() => expect(bodies).toEqual([{ targetCategoryId: 'home' }]))
})

it('asks before archiving a subcategory, and shows why it failed', async () => {
  apiHas(ALL)
  server.use(
    http.put(apiUrl('/categories/food/subcategories/shops/archive'), () => apiError(404, 'Category.SubcategoryNotFound')),
  )
  openSignedIn('/categorias/food')

  await openActions('Tiendas')
  fireEvent.click(await button('Archivar'))
  const sheet = await screen.findByRole('dialog', { name: '¿Archivar Tiendas?' })
  fireEvent.click(within(sheet).getByRole('button', { name: 'Archivar' }))

  expect(await within(sheet).findByRole('alert')).toHaveTextContent('Esa subcategoría ya no existe.')
})

it('archives a category and reactivates it', async () => {
  const categories = [{ ...FOOD }, HOME]
  apiHas(categories)
  apiAccepts('put', '/categories/food/archive', () => (categories[0].isArchived = true))
  apiAccepts('put', '/categories/food/reactivate', () => (categories[0].isArchived = false))
  openSignedIn('/categorias/food')

  fireEvent.click(await button('Archivar categoría'))
  const sheet = await screen.findByRole('dialog', { name: '¿Archivar Víveres?' })
  fireEvent.click(within(sheet).getByRole('button', { name: 'Archivar' }))

  fireEvent.click(await button('Reactivar categoría'))
  await button('Archivar categoría')
})

it('reactivates an archived subcategory', async () => {
  apiHas(ALL)
  const bodies = apiAccepts('put', '/categories/food/subcategories/old/reactivate')
  openSignedIn('/categorias/food')

  fireEvent.click(await button('Reactivar Mercado viejo'))
  await waitFor(() => expect(bodies).toHaveLength(1))
})

it('says when a category is gone', async () => {
  apiHas(ALL)
  openSignedIn('/categorias/nope')
  await screen.findByText('Esa categoría ya no existe')
})
