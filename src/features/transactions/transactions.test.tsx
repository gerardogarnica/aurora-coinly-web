import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Category } from '@/features/categories/services/categories.service'
import type { PaymentMethod } from '@/features/wallets/services/methods.service'
import type { Wallet } from '@/features/wallets/services/wallets.service'
import { apiError, openSignedIn } from '@/test/app'
import { apiUrl, server } from '@/test/msw-server'
import type { Transaction } from './services/transactions.service'

const CATEGORY = { notes: null, isArchived: false, group: null }
const category = (id: string, name: string, subcategories: string[], extra: Partial<Category> = {}) =>
  ({
    ...CATEGORY,
    categoryId: id,
    name,
    type: 'Expense',
    icon: 'tag',
    color: '#22C55E',
    subcategories: subcategories.map((subcategory) => ({
      subcategoryId: subcategory.toLowerCase(),
      name: subcategory,
      budgetType: 'Variable',
      isArchived: false,
    })),
    ...extra,
  }) as unknown as Category

const FOOD = category('food', 'Víveres', ['Supermercado', 'Tiendas'])
const HEALTH = category('health', 'Salud', ['Consultas'])
const WORK = category('work', 'Trabajo', ['Sueldo'], { type: 'Income' })
const CATEGORIES = [FOOD, HEALTH, WORK]
/** Nine expense categories: one more than what fits. */
const MANY = [
  ...['Vivienda', 'Transporte', 'Ropa', 'Ocio', 'Mascotas', 'Regalos', 'Educación'].map((name) =>
    category(name.toLowerCase(), name, [`${name} general`]),
  ),
  ...CATEGORIES,
]

const wallet = (id: string, name: string, balance: number, extra: Partial<Wallet> = {}) =>
  ({
    walletId: id,
    name,
    currencyCode: 'USD',
    balance,
    type: 'Daily',
    purpose: null,
    allowNegative: false,
    icon: 'landmark',
    color: '#3B82F6',
    isArchived: false,
    ...extra,
  }) as Wallet
const BANK = wallet('bank', 'Banco', 500)
const CASH = wallet('cash', 'Efectivo', 20)
const FUND = wallet('fund', 'Fondo', 900, { type: 'Savings' })

const method = (id: string, name: string, extra: Partial<PaymentMethod>) =>
  ({
    paymentMethodId: id,
    name,
    type: 'Immediate',
    isDefault: false,
    wallet: null,
    statementCutoffDay: null,
    suggestedPaymentDay: null,
    isArchived: false,
    notes: null,
    ...extra,
  }) as PaymentMethod
const from = ({ walletId, name, currencyCode }: Wallet) =>
  ({ walletId, name, currencyCode, type: 'Daily', icon: 'landmark', color: '#3B82F6' }) as PaymentMethod['wallet']
const DEBIT = method('debit', 'Débito', { isDefault: true, wallet: from(BANK) })
const COINS = method('coins', 'Monedas', { wallet: from(CASH) })
const VISA = method('visa', 'Visa', { type: 'Credit', statementCutoffDay: 20, suggestedPaymentDay: 5 })

const inCategory = ({ categoryId, name, type, icon, color, subcategories }: Category, index = 0) => ({
  categoryId,
  categoryName: name,
  subcategoryId: subcategories[index].subcategoryId,
  subcategoryName: subcategories[index].name,
  type,
  icon,
  color,
})
const paidWith = ({ paymentMethodId, name, type }: PaymentMethod) => ({ paymentMethodId, name, type })
const movedIn = ({ walletId, name, type, icon, color }: Wallet) => ({ walletId, name, type, icon, color })

const transaction = (id: string, description: string, amount: number, extra: Partial<Transaction> = {}): Transaction => ({
  transactionId: id,
  description,
  amount,
  currency: 'USD',
  transactionDate: '2026-12-28',
  maxPaymentDate: extra.transactionDate ?? '2026-12-28',
  paymentDate: null,
  type: 'Expense',
  status: 'Paid',
  isPaid: true,
  isOverdue: false,
  category: inCategory(FOOD),
  paymentMethod: paidWith(DEBIT),
  wallet: movedIn(BANK),
  notes: null,
  ...extra,
})
const LUNCH = transaction('lunch', 'Almuerzo', 8.5)
const SHOPPING = transaction('shopping', 'Compra grande', 64.32, {
  status: 'Pending',
  isPaid: false,
  maxPaymentDate: '2027-02-05',
  paymentMethod: paidWith(VISA),
  wallet: null,
})
const SALE = transaction('sale', 'Venta', 35, {
  transactionDate: '2026-12-27',
  type: 'Income',
  category: inCategory(WORK),
  paymentMethod: null,
})
const DOCTOR = transaction('doctor', 'Consulta médica', 40, {
  transactionDate: '2026-12-26',
  status: 'Planned',
  isPaid: false,
  isOverdue: true,
  category: inCategory(HEALTH),
  paymentMethod: null,
  wallet: null,
})
const SALARY = transaction('salary', 'Sueldo', 1450, {
  transactionDate: '2026-12-30',
  type: 'Income',
  status: 'Planned',
  isPaid: false,
  category: inCategory(WORK),
  paymentMethod: null,
  wallet: null,
})
const DECEMBER = [DOCTOR, SALE, LUNCH, SHOPPING, SALARY]

interface World {
  transactions?: Transaction[]
  categories?: Category[]
  wallets?: Wallet[]
  methods?: PaymentMethod[]
}

/** An API that filters by date and state, as the real one does. Returns what was sent to it. */
function apiHas({
  transactions = DECEMBER,
  categories = CATEGORIES,
  wallets = [BANK, CASH, FUND],
  methods = [DEBIT, COINS, VISA],
}: World = {}) {
  const sent: { request: string; body: unknown }[] = []
  const record = async ({ request }: { request: Request }) => {
    const text = await request.text()
    sent.push({
      request: `${request.method} ${new URL(request.url).pathname.replace('/aurora/coinly', '')}`,
      body: text ? JSON.parse(text) : null,
    })
    return HttpResponse.json('new', { status: 202 })
  }
  server.use(
    http.get(apiUrl('/categories'), () => HttpResponse.json(categories)),
    http.get(apiUrl('/wallets'), () => HttpResponse.json(wallets)),
    http.get(apiUrl('/methods'), () => HttpResponse.json(methods)),
    http.get(apiUrl('/transactions'), ({ request }) => {
      const { searchParams } = new URL(request.url)
      const [first, last, status] = ['from', 'to', 'st'].map((name) => searchParams.get(name))
      return HttpResponse.json(
        transactions.filter(
          (item) =>
            item.transactionDate >= first! &&
            item.transactionDate <= last! &&
            (status ? item.status === status : item.status !== 'Voided'),
        ),
      )
    }),
    http.get(apiUrl('/transactions/:id'), ({ params }) => {
      const found = transactions.find((item) => item.transactionId === params.id)
      return found ? HttpResponse.json(found) : apiError(404, 'Transaction.NotFound')
    }),
    http.post(apiUrl('/transactions'), record),
    http.post(apiUrl('/transactions/planned'), record),
    http.put(apiUrl('/transactions/pay'), record),
    http.put(apiUrl('/transactions/:id'), record),
    http.put(apiUrl('/transactions/:id/:action'), record),
    http.delete(apiUrl('/transactions/:id'), record),
  )
  return sent
}

const button = (name: string | RegExp) => screen.findByRole('button', { name })
const press = async (name: string | RegExp) => fireEvent.click(await button(name))
const write = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } })
const list = () => screen.findByRole('region', { name: 'Movimientos' })
const rowNames = (region: HTMLElement) => within(region).getAllByRole('listitem').map((row) => row.textContent)

beforeEach(() => {
  // Only the clock: the queries still need real timers. At this hour it is already the 29th in UTC.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 20) })
  return () => {
    vi.useRealTimers()
  }
})

describe('the list', () => {
  it('puts what is yet to happen first and then each day with what was spent', async () => {
    apiHas()
    openSignedIn('/movimientos')

    const region = await list()
    const planned = await within(region).findByRole('region', { name: 'Por ocurrir' })
    expect(rowNames(planned)).toEqual([
      'Consulta médica40.00, era para el 26. PlanificadoConfirmar',
      'SueldoMiércoles 30. Planificado+1,450.00',
    ])
    const today = within(region).getByRole('region', { name: 'Hoy, lunes 28' })
    expect(within(today).getByRole('heading')).toHaveTextContent('Gastaste 72.82')
    expect(rowNames(today)).toEqual(['Compra grandeVisa. Por pagar64.32', 'AlmuerzoDébito. Pagado8.50'])
    const sunday = within(region).getByRole('region', { name: 'Domingo 27' })
    expect(within(sunday).getByRole('heading')).not.toHaveTextContent('Gastaste')
    expect(rowNames(sunday)).toEqual(['VentaBanco. Pagado+35.00'])
  })

  it('keeps in sight what was planned for another month and never confirmed', async () => {
    apiHas({ transactions: [{ ...DOCTOR, transactionDate: '2026-11-20' }] })
    openSignedIn('/movimientos')
    expect(await screen.findByText(/era para el 20 de noviembre/)).toBeInTheDocument()
  })

  it('filters by state and by type, and says when nothing is left', async () => {
    apiHas()
    const router = openSignedIn('/movimientos')
    await within(await list()).findByText('Almuerzo')

    await press('Por pagar')
    await waitFor(async () => expect(rowNames(await list())).toEqual(['Compra grandeVisa. Por pagar64.32']))
    expect(router.state.location.search).toBe('?estado=por-pagar')

    await press('Ingreso')
    await screen.findByText('Nada coincide con lo que buscas')
    await press('Quitar los filtros')
    await within(await list()).findByText('Almuerzo')
    expect(router.state.location.search).toBe('')
  })

  it('finds a transaction without its accents, also by its category', async () => {
    apiHas()
    openSignedIn('/movimientos')
    await within(await list()).findByText('Almuerzo')

    const [search] = screen.getAllByLabelText('Buscar en este mes')
    fireEvent.change(search, { target: { value: 'medica' } })
    await waitFor(async () => expect(within(await list()).getAllByRole('listitem')).toHaveLength(1))
    fireEvent.change(search, { target: { value: 'viveres' } })
    await waitFor(async () => expect(within(await list()).getAllByRole('listitem')).toHaveLength(2))
  })

  it('shows the voided ones only when asked, and they count for nothing', async () => {
    apiHas({ transactions: [LUNCH, transaction('mistake', 'Duplicado', 99, { status: 'Voided', isPaid: false })] })
    openSignedIn('/movimientos')
    await within(await list()).findByText('Almuerzo')
    expect(within(await list()).queryByText('Duplicado')).not.toBeInTheDocument()

    await press('Filtrar')
    fireEvent.click(await screen.findByLabelText('Mostrar anulados'))
    await press('Ver 2 movimientos')
    expect(await screen.findByText('Gastaste 8.50')).toBeInTheDocument()
    expect(within(await list()).getByText('Duplicado')).toBeInTheDocument()
  })

  it('opens another month, also one of the next year', async () => {
    apiHas({ transactions: [...DECEMBER, { ...SALARY, transactionId: 'next', transactionDate: '2027-01-30' }] })
    const router = openSignedIn('/movimientos')
    await press(/Movimientos de Diciembre/)
    await press('Año siguiente')
    await press('Enero')
    await waitFor(() => expect(router.state.location.search).toBe('?mes=2027-01'))
    await waitFor(async () => expect(rowNames(await list())).toEqual(['SueldoSábado 30. Planificado+1,450.00']))
  })

  it('explains a failed load and tries again', async () => {
    apiHas()
    server.use(http.get(apiUrl('/transactions'), () => apiError(400, 'Some.Error'), { once: true }))
    openSignedIn('/movimientos')
    await screen.findByText('No pudimos cargar tus movimientos')
    await press('Reintentar')
    await within(await list()).findByText('Almuerzo')
  })
})

describe('recording', () => {
  it('records an expense with only the amount and the category', async () => {
    const sent = apiHas()
    const router = openSignedIn('/registrar')

    fireEvent.change(await screen.findByLabelText('¿Cuánto gastaste?'), { target: { value: '12,5' } })
    await press('Víveres')
    expect(screen.getByText('Sale de Banco.').parentElement).toHaveTextContent('500.00 → quedará en 487.50')
    await press('Guardar gasto')

    await waitFor(() => expect(router.state.location.pathname).toBe('/movimientos'))
    expect(sent).toEqual([
      {
        request: 'POST /transactions',
        body: {
          type: 'Expense',
          subcategoryId: 'supermercado',
          paymentMethodId: 'debit',
          walletId: null,
          description: 'Supermercado',
          transactionDate: '2026-12-28',
          currencyCode: 'USD',
          amount: 12.5,
          notes: null,
        },
      },
    ])
  })

  it('says when a credit purchase will be paid, and shows the month it was made in', async () => {
    const sent = apiHas()
    const router = openSignedIn('/registrar')
    fireEvent.change(await screen.findByLabelText('¿Cuánto gastaste?'), { target: { value: '30' } })
    await press('Víveres')
    await press('Tiendas')
    await press(/¿Con qué pagaste\?/)
    await press(/^Visa/)
    await screen.findByText(/Se suma a tu Visa del 5 de febrero/)
    write('Fecha', '2026-11-10')
    expect(screen.getByText(/Tocaba pagarlo el 5 de diciembre/)).toBeInTheDocument()
    write('Descripción', '  Pan ')
    await press('Agregar una nota')
    write('Nota', 'Para la cena')
    await press('Guardar gasto')

    await waitFor(() => expect(router.state.location.search).toBe('?mes=2026-11'))
    expect(sent[0].body).toMatchObject({
      subcategoryId: 'tiendas',
      paymentMethodId: 'visa',
      description: 'Pan',
      transactionDate: '2026-11-10',
      notes: 'Para la cena',
    })
  })

  it('asks for what is missing, and warns at once when the money is not enough', async () => {
    const sent = apiHas()
    openSignedIn('/registrar')
    await press('Guardar gasto')
    expect(screen.getByRole('alert')).toHaveTextContent('Escribe el monto')
    write('¿Cuánto gastaste?', '10')
    expect(screen.getByRole('alert')).toHaveTextContent('Elige una categoría')
    await press('Salud')
    write('¿Cuánto gastaste?', '900')
    expect(screen.getByRole('alert')).toHaveTextContent('No alcanza: en Banco hay 500.00')
    await press('Guardar gasto')
    expect(sent).toEqual([])
  })

  it('records an income in the account of the last one', async () => {
    const sent = apiHas({ transactions: [{ ...SALE, wallet: movedIn(FUND) }] })
    openSignedIn('/registrar')
    await press('Ingreso')
    write('¿Cuánto recibiste?', '20')
    await press('Trabajo')
    expect(screen.getByText('Entra en Fondo.')).toBeInTheDocument()
    await press('Guardar ingreso')
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0].body).toMatchObject({ type: 'Income', walletId: 'fund', paymentMethodId: null, description: 'Sueldo' })
  })

  it('plans an expense without choosing how it will be paid', async () => {
    const sent = apiHas()
    openSignedIn('/registrar?tipo=planificar')
    fireEvent.change(await screen.findByLabelText('¿Cuánto será?'), { target: { value: '85' } })
    await press('Salud')
    expect(await button(/Elegir al pagar/)).toBeInTheDocument()
    expect(screen.getByText('Aún no mueve tu dinero.')).toBeInTheDocument()
    write('Fecha prevista', '2027-01-15')
    await press('Planificar gasto')
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({
      request: 'POST /transactions/planned',
      body: { paymentMethodId: null, walletId: null, transactionDate: '2027-01-15', amount: 85 },
    })
  })

  it('shows the most used categories, and keeps the form while choosing among all', async () => {
    apiHas({ categories: MANY })
    openSignedIn('/registrar')

    const coins = await screen.findByRole('group', { name: 'Categoría' })
    const names = () => within(coins).getAllByRole('button').map((coin) => coin.textContent)
    // Víveres was used twice and Salud once; the rest keep their order.
    expect(names().slice(0, 3)).toEqual(['Víveres', 'Salud', 'Vivienda'])
    expect(names()).toHaveLength(8)
    write('¿Cuánto gastaste?', '15')

    await press(/Ver todas/)
    write('Buscar categoría o subcategoría', 'educacion gen')
    await press(/Educación/)
    await waitFor(() => expect(screen.queryByLabelText('Buscar categoría o subcategoría')).not.toBeInTheDocument())
    expect(names()[0]).toBe('Educación')
    expect(within(coins).getByRole('button', { name: 'Educación' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('¿Cuánto gastaste?')).toHaveValue('15')
  })

  it('leads to what is missing before the first expense', async () => {
    apiHas({ transactions: [], methods: [] })
    openSignedIn('/registrar')
    expect(await screen.findByRole('link', { name: 'Crear método de pago' })).toHaveAttribute('href', '/cuentas/metodos/nuevo')
  })

  it('explains a refused expense and keeps what was written', async () => {
    apiHas()
    server.use(http.post(apiUrl('/transactions'), () => apiError(400, 'Wallet.InsufficientFunds')))
    openSignedIn('/registrar')
    fireEvent.change(await screen.findByLabelText('¿Cuánto gastaste?'), { target: { value: '5' } })
    await press('Salud')
    await press('Guardar gasto')
    expect(await screen.findByRole('alert')).toHaveTextContent('No hay saldo suficiente')
    expect(screen.getByLabelText('¿Cuánto gastaste?')).toHaveValue('5')
  })
})

describe('one transaction', () => {
  it('confirms a planned one with the real amount, day and method', async () => {
    const sent = apiHas()
    const router = openSignedIn('/movimientos/doctor/confirmar')
    fireEvent.change(await screen.findByLabelText('¿Cuánto fue al final?'), { target: { value: '45' } })
    expect(await button('Sáb 26')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('radio', { name: /Visa/ })).toHaveAccessibleName(/Se paga el 5 de febrero/)
    fireEvent.click(screen.getByRole('radio', { name: /Monedas/ }))
    expect(screen.getByRole('alert')).toHaveTextContent('No alcanza: en Efectivo hay 20.00')
    fireEvent.click(screen.getByRole('radio', { name: /Débito/ }))
    await press('Confirmar 45.00')

    await waitFor(() => expect(router.state.location.pathname).toBe('/movimientos'))
    expect(sent).toEqual([
      {
        request: 'PUT /transactions/doctor/confirm',
        body: { transactionDate: '2026-12-26', amount: 45, paymentMethodId: 'debit', walletId: null },
      },
    ])
  })

  it('can confirm before the planned day, but never on a day to come', async () => {
    apiHas()
    openSignedIn('/movimientos/salary/confirmar')
    expect(await button('Hoy')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: 'Mié 30' })).not.toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Banco/ })).toBeChecked()
  })

  it('voids an expense and says where the money goes', async () => {
    const sent = apiHas()
    openSignedIn('/movimientos/lunch')
    await press('Anular')
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent('Los 8.50 vuelven a Banco.')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Anular' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(sent).toEqual([{ request: 'PUT /transactions/lunch/void', body: { voidedOn: '2026-12-28' } }])
  })

  it('deletes a planned one and goes back to the list', async () => {
    const transactions = [...DECEMBER]
    const sent = apiHas({ transactions })
    server.use(
      http.delete(apiUrl('/transactions/salary'), () => {
        transactions.splice(transactions.indexOf(SALARY), 1)
        return new HttpResponse(null, { status: 202 })
      }),
    )
    const asked: string[] = []
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'GET') asked.push(new URL(request.url).pathname)
    })
    const router = openSignedIn('/movimientos/salary?tipo=ingreso')
    await press('Eliminar')
    asked.length = 0
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(router.state.location.pathname + router.state.location.search).toBe('/movimientos?tipo=ingreso'))
    await waitFor(async () => expect(rowNames(await list())).toEqual(['VentaBanco. Pagado+35.00']))
    expect(sent).toEqual([])
    // What was just deleted isn't asked for again.
    expect(asked.filter((path) => path.endsWith('/salary'))).toEqual([])
    server.events.removeAllListeners()
  })

  it('undoes the payment of a credit purchase', async () => {
    const sent = apiHas({
      transactions: [{ ...SHOPPING, status: 'Paid', isPaid: true, paymentDate: '2026-12-28', wallet: movedIn(BANK) }],
    })
    openSignedIn('/movimientos/shopping')
    await press('Deshacer el pago')
    await press('Deshacer')
    await waitFor(() => expect(sent).toEqual([{ request: 'PUT /transactions/shopping/undopayment', body: { undoneOn: '2026-12-28' } }]))
  })

  it('edits a paid one without touching what moved the money', async () => {
    const sent = apiHas()
    const router = openSignedIn('/movimientos/lunch/editar')
    await screen.findByText(/Ya está pagado/)
    expect(screen.queryByLabelText('Fecha')).not.toBeInTheDocument()
    write('Descripción', 'Almuerzo con el equipo')
    await press('Salud')
    await press('Guardar cambios')
    await waitFor(() => expect(router.state.location.pathname).toBe('/movimientos/lunch'))
    expect(sent[0].body).toEqual({
      subcategoryId: 'consultas',
      paymentMethodId: 'debit',
      walletId: 'bank',
      description: 'Almuerzo con el equipo',
      transactionDate: '2026-12-28',
      currencyCode: 'USD',
      amount: 8.5,
      notes: null,
    })
  })

  it('offers only credit methods to a purchase that is yet to be paid', async () => {
    apiHas()
    openSignedIn('/movimientos/shopping/editar')
    await press(/¿Con qué pagaste\?/)
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', { name: /Visa/ })).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: /Débito/ })).not.toBeInTheDocument()
  })

  it('says when it is gone, and does not edit a voided one', async () => {
    apiHas({ transactions: [{ ...LUNCH, status: 'Voided' }] })
    const router = openSignedIn('/movimientos/nope')
    await screen.findByText('Ese movimiento ya no existe')
    await router.navigate('/movimientos/lunch/editar')
    await screen.findByText(/No cuenta en tus gastos/)
    expect(router.state.location.pathname).toBe('/movimientos/lunch')
  })
})

describe('paying a card', () => {
  const due = (id: string, description: string, amount: number, day: string, maxPaymentDate: string) =>
    ({ ...SHOPPING, transactionId: id, description, amount, transactionDate: day, maxPaymentDate }) as Transaction
  const DUES = [
    due('a', 'Supermercado', 216.6, '2026-12-12', '2027-01-05'),
    due('b', 'Restaurante', 34.07, '2026-12-15', '2027-01-05'),
    due('c', 'Zapatos', 161.71, '2026-12-22', '2027-02-05'),
  ]

  it('starts with the next payment, and takes purchases out and in', async () => {
    const sent = apiHas({ transactions: DUES })
    const router = openSignedIn('/movimientos/pagar?metodo=visa')
    await screen.findByText('Vence el 5 de enero')
    fireEvent.click(screen.getByRole('checkbox', { name: /Restaurante/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Zapatos/ }))
    expect(screen.getByText('De varias fechas de pago')).toBeInTheDocument()
    write('Fecha del pago', '2026-12-20')
    expect(screen.getByRole('alert')).toHaveTextContent('Compraste algo el 22 de diciembre')
    write('Fecha del pago', '2026-12-28')
    await press('Pagar 378.31')

    await waitFor(() => expect(router.state.location.pathname).toBe('/cuentas/metodos'))
    expect(sent).toEqual([
      {
        request: 'PUT /transactions/pay',
        body: { transactionIds: ['a', 'c'], walletId: 'bank', paymentDate: '2026-12-28' },
      },
    ])
  })

  it('pays only the purchase it was opened from, never with savings', async () => {
    apiHas({ transactions: DUES })
    openSignedIn('/movimientos/pagar?metodo=visa&movimiento=c')
    await button('Pagar 161.71')
    await press(/Sale de/)
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).queryByText('Fondo')).not.toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: /Efectivo/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No alcanza: en Efectivo hay 20.00')
  })

  it('says when there is nothing to pay', async () => {
    apiHas({ transactions: [LUNCH] })
    openSignedIn('/movimientos/pagar?metodo=visa')
    await screen.findByText('No debes nada con Visa')
  })
})
