import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Category } from '@/features/categories/services/categories.service'
import type { Wallet } from '@/features/wallets/services/wallets.service'
import { apiError, openSignedIn } from '@/test/app'
import { apiUrl, server } from '@/test/msw-server'
import { missingFrom, monthlyShare } from './lib/goal-share'
import { amountIn, changeAfter, startChoices } from './lib/schedule'

const PLAN = {
  currency: 'USD',
  available: 82,
  income: { planned: 1450, actual: 35 },
  fixedExpenses: { planned: 573, actual: 502.39 },
  variableExpenses: { planned: 525, actual: 505.75 },
  occasionalContributions: { planned: 120, actual: 120 },
  savings: { planned: 150, actual: 100 },
  unbudgetedSpending: 14,
  occasionalSpending: 210.67,
}
const budget = (id: string, name: string, spent: number, amount: number, budgetType = 'Variable') => ({
  budgetId: id,
  subcategoryId: `s-${id}`,
  subcategoryName: name,
  budgetType,
  spent,
  amount,
  remaining: Math.round((amount - spent) * 100) / 100,
  currency: 'USD',
  startMonth: '2026-10-01',
  lastMonth: null,
})
const BUDGETS = {
  month: '2026-12-01',
  categories: [
    { categoryId: 'res', name: 'Restaurantes', icon: 'utensils', color: '#F97316', totals: [], budgets: [budget('cafe', 'Cafés', 131.65, 100)] },
    { categoryId: 'viv', name: 'Vivienda', icon: 'house', color: '#6366F1', totals: [], budgets: [budget('arr', 'Arriendo', 420, 420, 'Fixed')] },
  ],
  unbudgeted: [{ subcategoryId: 's-cine', subcategoryName: 'Cine', categoryId: 'oci', categoryName: 'Ocio', amount: 14, currency: 'USD' }],
}
const CAFES = {
  ...budget('cafe', 'Cafés', 131.65, 100),
  category: { categoryId: 'res', categoryName: 'Restaurantes', icon: 'utensils', color: '#F97316', subcategoryId: 's-cafe', subcategoryName: 'Cafés' },
  amounts: [{ fromMonth: '2026-10-01', amount: 100 }],
  purchases: [{ transactionId: 't1', description: 'Cena', date: '2026-12-15', amount: 131.65, status: 'Pending' }],
}
const TRIP = {
  savingsContributionId: 'c1',
  wallet: { walletId: 'trip', name: 'Galápagos', icon: 'plane', color: '#14B8A6', purpose: 'SpecificGoal' },
  amount: 50,
  amounts: [{ fromMonth: '2026-10-01', amount: 50 }],
  contributed: 0,
  withdrawn: 0,
  remaining: 50,
  currency: 'USD',
  startMonth: '2026-10-01',
  lastMonth: null,
}
const GOAL = {
  annualGoalId: 'g1',
  categoryId: 'oci',
  categoryName: 'Ocio',
  subcategoryId: 's-viajes',
  subcategoryName: 'Viajes',
  currency: 'USD',
  goal: 900,
  spent: 640,
  remaining: 260,
  startMonth: '2026-01-01',
  lastMonth: null,
  contributions: Array.from({ length: 12 }, (_, i) => ({ month: `2026-${String(i + 1).padStart(2, '0')}-01`, amount: 75 })),
}
const subcategory = (id: string, name: string, budgetType: string) => ({ subcategoryId: `s-${id}`, name, budgetType, isArchived: false })
const CATEGORIES = [
  { categoryId: 'res', name: 'Restaurantes', type: 'Expense', icon: 'utensils', color: '#F97316', isArchived: false, subcategories: [subcategory('cafe', 'Cafés', 'Variable')] },
  {
    categoryId: 'oci',
    name: 'Ocio',
    type: 'Expense',
    icon: 'plane',
    color: '#14B8A6',
    isArchived: false,
    subcategories: [subcategory('cine', 'Cine', 'Variable'), subcategory('viajes', 'Viajes', 'Occasional'), subcategory('gym', 'Gimnasio', 'Fixed'), subcategory('hotel', 'Hotel', 'Occasional')],
  },
] as unknown as Category[]
const wallet = (walletId: string, name: string, type: string, purpose: string | null, balance = 500) =>
  ({ walletId, name, type, purpose, balance, currencyCode: 'USD', icon: 'landmark', color: '#3B82F6', isArchived: false, allowNegative: false }) as Wallet
const WALLETS = [
  wallet('bank', 'Banco', 'Daily', null),
  wallet('trip', 'Galápagos', 'Savings', 'SpecificGoal'),
  wallet('year', 'Gastos del año', 'Savings', 'OccasionalExpenses', 400),
  wallet('fund', 'Emergencias', 'Savings', 'EmergencyFund'),
]

/** What the app sent, as `PUT /budgets/cafe/amount`, with its body. */
let sent: { request: string; body: unknown }[]

function apiHas(changes: Partial<Record<'plan' | 'budgets' | 'goals' | 'contributions' | 'incomes' | 'wallets', unknown>> = {}) {
  const base = apiUrl('')
  const record = async ({ request }: { request: Request }) => {
    const text = await request.text()
    sent.push({ request: `${request.method} ${request.url.replace(base, '')}`, body: text ? JSON.parse(text) : null })
    return new HttpResponse(null, { status: 202 })
  }
  server.use(
    http.get(apiUrl('/plan'), () => HttpResponse.json({ currencies: changes.plan ?? [PLAN] })),
    http.get(apiUrl('/budgets'), () => HttpResponse.json(changes.budgets ?? BUDGETS)),
    http.get(apiUrl('/budgets/cafe'), () => HttpResponse.json(CAFES)),
    http.get(apiUrl('/annualgoals'), () => HttpResponse.json(changes.goals ?? [GOAL])),
    http.get(apiUrl('/contributions'), () => HttpResponse.json({ contributions: changes.contributions ?? [TRIP] })),
    http.get(apiUrl('/expectedincomes'), () => HttpResponse.json(changes.incomes ?? [])),
    http.get(apiUrl('/categories'), () => HttpResponse.json(CATEGORIES)),
    http.get(apiUrl('/wallets'), () => HttpResponse.json(changes.wallets ?? WALLETS)),
    http.get(apiUrl('/transactions'), () => HttpResponse.json([])),
    http.post(apiUrl('/*'), record),
    http.put(apiUrl('/*'), record),
    http.delete(apiUrl('/*'), record),
  )
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  sent = []
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 20) })
  return () => {
    vi.useRealTimers()
  }
})

describe('the plan of the month', () => {
  it('says what is left free, each part and what needs a decision', async () => {
    apiHas()
    openSignedIn('/plan')
    const parts = await screen.findByRole('list', { name: 'Partes del plan' })
    expect(screen.getByText('$82.00')).toBeInTheDocument()
    expect(screen.getByText('Esperas 1,450.00 y han llegado 35.00.')).toBeInTheDocument()
    expect(within(parts).getByRole('link', { name: /Ocasionales Apartado 120\.00, gastado 210\.67 120\.00/ })).toHaveAttribute(
      'href',
      '/plan/presupuestos?ver=metas',
    )

    const review = screen.getByRole('region', { name: 'Para revisar' })
    expect(within(review).getAllByRole('link').map((link) => link.getAttribute('aria-label'))).toEqual([
      'Ajustar Cafés',
      'Apartar Galápagos',
      'Agregar Cine',
    ])
    expect(within(review).getByText('Te pasaste 31.65')).toBeInTheDocument()
    expect(within(review).getByText('Faltan 50.00 por apartar')).toBeInTheDocument()
    expect(within(review).getByRole('link', { name: 'Apartar Galápagos' })).toHaveAttribute(
      'href',
      '/cuentas/transferir?hacia=trip&monto=50.00',
    )
  })

  it('asks for the goals too when their account is behind', async () => {
    apiHas({ plan: [{ ...PLAN, occasionalContributions: { planned: 120, actual: 45 } }] })
    openSignedIn('/plan')
    const review = await screen.findByRole('region', { name: 'Para revisar' })
    expect(within(review).getByText('Faltan 75.00 por apartar')).toBeInTheDocument()
    expect(within(review).getByRole('link', { name: 'Apartar Gastos del año' })).toBeInTheDocument()
  })

  it('says how much is missing when it plans more than comes in', async () => {
    apiHas({ plan: [{ ...PLAN, available: -40 }] })
    openSignedIn('/plan')
    expect(await screen.findByText('$40.00')).toBeInTheDocument()
    expect(screen.getAllByText('Faltan en tu plan').length).toBeGreaterThan(0)
  })

  it('has no free amount without an expected income', async () => {
    apiHas({ plan: [{ ...PLAN, available: null, income: { planned: null, actual: 35 } }] })
    openSignedIn('/plan')
    // 573 + 525 + 120 + 150.
    expect(await screen.findByText('$1,368.00')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Di cuánto esperas recibir/ })).toHaveAttribute('href', '/plan/ingreso')
  })

  it('starts by the income when there is no plan, but not in the past', async () => {
    apiHas({ plan: [] })
    const router = openSignedIn('/plan')
    expect(await screen.findByText('Aún no tienes un plan para diciembre')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Indicar mi ingreso' })).toBeInTheDocument()

    await router.navigate('/plan?mes=2026-08')
    expect(await screen.findByText('No tenías un plan en agosto')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Indicar mi ingreso' })).not.toBeInTheDocument()
  })

  it('keeps each currency apart', async () => {
    apiHas({ plan: [{ ...PLAN, currency: 'EUR', available: 10 }, PLAN] })
    openSignedIn('/plan')
    expect(await screen.findByText('$82.00')).toBeInTheDocument()
    press('EUR')
    expect(await screen.findByText('€10.00')).toBeInTheDocument()
    expect(screen.queryByText('Te pasaste 31.65')).not.toBeInTheDocument()
  })

  it('shows nothing half done when a part fails', async () => {
    apiHas()
    server.use(http.get(apiUrl('/budgets'), () => apiError(400, 'X')))
    openSignedIn('/plan')
    expect(await screen.findByText('No pudimos cargar tu plan')).toBeInTheDocument()
    expect(screen.queryByText('$82.00')).not.toBeInTheDocument()
  })
})

describe('the budgets', () => {
  it('lists one kind at a time, with what is left', async () => {
    apiHas()
    openSignedIn('/plan/presupuestos')
    const fixed = await screen.findByRole('list', { name: 'Fijos' })
    expect(within(fixed).getByRole('link')).toHaveTextContent('Arriendo Completo420.00 de 420.00')
    press('Variables')
    const variable = await screen.findByRole('list', { name: 'Variables' })
    expect(within(variable).getByRole('link')).toHaveTextContent('Cafés Te pasaste 31.65131.65 de 100.00')
  })

  it('changes the amount from the month chosen and says what it leaves free', async () => {
    apiHas()
    const router = openSignedIn('/plan/presupuestos/cafe')
    await screen.findByText('Gastado en diciembre')
    press('Enero')
    type('¿Cuánto al mes?', '120')
    expect(await screen.findByText('62.00')).toBeInTheDocument()
    press('Guardar cambio')
    await waitFor(() => expect(router.state.location.pathname).toBe('/plan/presupuestos'))
    expect(router.state.location.search).toBe('?ver=variables')
    expect(sent).toEqual([{ request: 'PUT /budgets/cafe/amount', body: { amount: 120, fromMonth: '2027-01-01' } }])
  })

  it('sends only what changed: here, the type and the last month', async () => {
    apiHas()
    openSignedIn('/plan/presupuestos/cafe')
    await screen.findByText('Gastado en diciembre')
    press('Fijo')
    press('Hasta un mes')
    const sheet = await screen.findByRole('dialog', { name: '¿Cuál es el último mes?' })
    expect(within(sheet).getByRole('button', { name: 'Noviembre' })).toBeDisabled()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Diciembre' }))
    // With December as its last month, a change can't start in January.
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Enero' })).not.toBeInTheDocument())
    press('Guardar cambio')
    await waitFor(() => expect(sent).toHaveLength(2))
    expect(sent).toEqual([
      { request: 'PUT /categories/res/subcategories/s-cafe', body: { name: 'Cafés', budgetType: 'Fixed' } },
      { request: 'PUT /budgets/cafe/lastmonth', body: { lastMonth: '2026-12-01' } },
    ])
  })

  it('ends it before this month, and shows the purchases behind the figure', async () => {
    apiHas()
    openSignedIn('/plan/presupuestos/cafe')
    expect(await screen.findByRole('link', { name: /Cena.*Por pagar.*131\.65/, hidden: true })).toHaveAttribute('href', '/movimientos/t1')
    press('Terminar presupuesto')
    const sheet = await screen.findByRole('dialog', { name: '¿Terminar presupuesto de Cafés?' })
    fireEvent.click(within(sheet).getByRole('button', { name: 'Terminar' }))
    await waitFor(() =>
      expect(sent).toEqual([{ request: 'PUT /budgets/cafe/lastmonth', body: { lastMonth: '2026-11-01' } }]),
    )
  })

  it('goes on with a goal when the expense becomes occasional', async () => {
    apiHas()
    const router = openSignedIn('/plan/presupuestos/cafe')
    await screen.findByText('Gastado en diciembre')
    press('Ocasional')
    press(await screen.findByRole('button', { name: 'Cambiar a ocasional' }).then(() => 'Cambiar a ocasional'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/plan/metas/nueva'))
    expect(router.state.location.search).toBe('?subcategoria=s-cafe')
    expect(sent[0].body).toEqual({ name: 'Cafés', budgetType: 'Occasional' })
  })

  it('offers first what already has spending, and never what has a budget', async () => {
    apiHas()
    openSignedIn('/plan/presupuestos/nuevo')
    const options = await screen.findAllByRole('button', { name: /en (diciembre|Ocio)/ })
    expect(options.map((option) => option.textContent)).toEqual([
      'Cine Variable, gastaste 14.00 en diciembre',
      'Gimnasio Fijo en Ocio',
    ])
    fireEvent.click(options[0])
    press(await screen.findByRole('button', { name: 'Agregar presupuesto' }).then(() => 'Agregar presupuesto'))
    expect(await screen.findByText('Escribe un monto mayor que cero')).toBeInTheDocument()
    expect(sent).toEqual([])

    type('¿Cuánto al mes?', '20')
    press('Agregar presupuesto')
    await waitFor(() =>
      expect(sent).toEqual([
        {
          request: 'POST /budgets',
          body: { subcategoryId: 's-cine', currencyCode: 'USD', amount: 20, startMonth: '2026-12-01', lastMonth: null },
        },
      ]),
    )
  })

  it('says why it could not be added and keeps what was written', async () => {
    apiHas()
    server.use(http.post(apiUrl('/budgets'), () => apiError(409, 'Budget.AlreadyExists')))
    openSignedIn('/plan/presupuestos/nuevo?subcategoria=s-gym')
    await screen.findByLabelText('¿Cuánto al mes?')
    type('¿Cuánto al mes?', '20')
    press('Agregar presupuesto')
    expect(await screen.findByText('Ya tiene un presupuesto en esos meses.')).toBeInTheDocument()
    expect(screen.getByLabelText('¿Cuánto al mes?')).toHaveValue('20')
  })
})

describe('a budget that was just changed', () => {
  it('opens with its new last month, not with the one it had', async () => {
    apiHas()
    const router = openSignedIn('/plan/presupuestos/cafe')
    await screen.findByText('Gastado en diciembre')
    press('Hasta un mes')
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Diciembre' }))
    press('Guardar cambio')
    await waitFor(() => expect(sent).toHaveLength(1))
    await screen.findByRole('list', { name: 'Variables' })

    server.use(http.get(apiUrl('/budgets/cafe'), () => HttpResponse.json({ ...CAFES, lastMonth: '2026-12-01' })))
    await router.navigate('/plan/presupuestos/cafe')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Hasta un mes' })).toHaveAttribute('aria-pressed', 'true'))
    press('Guardar cambio')
    await waitFor(() => expect(router.state.location.pathname).toBe('/plan/presupuestos'))
    expect(sent).toHaveLength(1)
  })
})

describe('the annual goals', () => {
  it('says what to set aside this month and where it waits', async () => {
    apiHas()
    openSignedIn('/plan/presupuestos?ver=metas')
    expect(await screen.findByText('$75.00')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Metas de 2026' })).toHaveTextContent('640.00 de 900.00 al año, 75.00 al mes')
    expect(screen.getByRole('list', { name: 'Lo que tienes apartado' })).toHaveTextContent('Gastos del año')
  })

  it('splits a new one between the months left, without what was already spent', async () => {
    apiHas()
    server.use(
      http.get(apiUrl('/transactions'), () =>
        HttpResponse.json([
          { transactionId: 'a', amount: 120, currency: 'USD', status: 'Paid', category: { subcategoryId: 's-hotel' } },
          { transactionId: 'b', amount: 99, currency: 'USD', status: 'Planned', category: { subcategoryId: 's-hotel' } },
        ]),
      ),
    )
    openSignedIn('/plan/metas/nueva?subcategoria=s-hotel')
    await screen.findByLabelText('¿Cuánto al año?')
    type('¿Cuánto al año?', '600')
    expect(await screen.findByText('Aparta 480.00 en diciembre')).toBeInTheDocument()
    press('Enero')
    expect(await screen.findByText('Aparta 50.00 al mes')).toBeInTheDocument()
    press('Agregar meta')
    await waitFor(() =>
      expect(sent).toEqual([
        {
          request: 'POST /annualgoals',
          body: { subcategoryId: 's-hotel', currencyCode: 'USD', amount: 600, startMonth: '2027-01-01' },
        },
      ]),
    )
  })
})

describe('the savings and the income', () => {
  it('opens the transfer with the account and what is missing, and comes back', async () => {
    apiHas()
    const router = openSignedIn('/plan/ahorro')
    fireEvent.click(await screen.findByRole('link', { name: 'Apartar para Galápagos' }))
    press(await screen.findByRole('button', { name: 'Transferir 50.00' }).then(() => 'Transferir 50.00'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/plan/ahorro'))
    expect(sent[0]).toMatchObject({
      request: 'POST /wallets/transfer',
      body: { sourceWalletId: 'bank', destinationWalletId: 'trip', amount: 50, transferredOn: '2026-12-28' },
    })
  })

  it('only offers the savings accounts that can have a contribution', async () => {
    apiHas()
    openSignedIn('/plan/ahorro/nuevo')
    fireEvent.click(await screen.findByRole('button', { name: /Emergencias/ }))
    expect(screen.queryByRole('button', { name: /Gastos del año|Galápagos/ })).not.toBeInTheDocument()
    await screen.findByLabelText('¿Cuánto apartas al mes?')
    type('¿Cuánto apartas al mes?', '100')
    press('Agregar aporte')
    await waitFor(() =>
      expect(sent[0]).toEqual({
        request: 'POST /contributions',
        body: { walletId: 'fund', amount: 100, startMonth: '2026-12-01', lastMonth: null },
      }),
    )
  })

  it('creates the expected income', async () => {
    apiHas()
    const router = openSignedIn('/plan/ingreso')
    await screen.findByLabelText('¿Cuánto esperas al mes?')
    type('¿Cuánto esperas al mes?', '1500')
    press('Guardar')
    await waitFor(() => expect(router.state.location.pathname).toBe('/plan'))
    expect(sent[0].request).toBe('POST /expectedincomes')
  })

  it('changes the one there is', async () => {
    apiHas({
      incomes: [{ expectedIncomeId: 'i1', currency: 'USD', amount: 1450, amounts: [{ fromMonth: '2026-10-01', amount: 1450 }], startMonth: '2026-10-01', lastMonth: null }],
    })
    openSignedIn('/plan/ingreso')
    expect(await screen.findByLabelText('¿Cuánto esperas al mes?')).toHaveValue('1,450.00')
    type('¿Cuánto esperas al mes?', '1600')
    press('Guardar cambio')
    await waitFor(() =>
      expect(sent).toEqual([{ request: 'PUT /expectedincomes/i1/amount', body: { amount: 1600, fromMonth: '2026-12-01' } }]),
    )
  })
})

describe('the months of an amount', () => {
  const schedule = {
    amounts: [
      { fromMonth: '2027-03-01', amount: 130 },
      { fromMonth: '2026-10-01', amount: 100 },
    ],
  }

  it('is worth its last change until each month', () => {
    expect(['2026-12', '2027-03', '2028-01'].map((month) => amountIn(schedule, month))).toEqual([100, 130, 130])
    expect(changeAfter(schedule, '2027-01')?.amount).toBe(130)
    expect(changeAfter(schedule, '2027-03')).toBeUndefined()
  })

  it('can change from this month on, within its own months', () => {
    expect(startChoices('2026-12')).toEqual(['2026-12', '2027-01'])
    expect(startChoices('2026-10')).toEqual(['2026-12', '2027-01'])
    expect(startChoices('2027-04')).toEqual(['2026-12', '2027-01', '2027-04'])
    expect(startChoices('2026-12', '2027-02-01')).toEqual(['2027-02', '2027-03'])
    expect(startChoices('2026-12', '2026-10-01', '2026-12')).toEqual(['2026-12'])
  })
})

describe('what a goal asks for each month', () => {
  // The examples of the API's stories.
  it('is what is missing between the months left', () => {
    expect(monthlyShare(1200, '2026-01')).toBe(100)
    expect(monthlyShare(600 - 120, '2026-07')).toBe(80)
    expect(monthlyShare(100, '2026-01')).toBe(8.33)
    expect(monthlyShare(-20, '2026-07')).toBe(0)
  })

  it('counts what was asked before a change', () => {
    const goal = { goal: 1200, contributions: GOAL.contributions.map(({ month }) => ({ month, amount: 100 })) }
    expect(monthlyShare(missingFrom(goal, 1800, '2026-07'), '2026-07')).toBe(200)
    expect(monthlyShare(missingFrom(goal, 1800, '2027-01'), '2027-01')).toBe(150)
  })
})
