import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { queryKeys } from '@/shared/api/query-keys'
import { apiError, openSignedIn } from '@/test/app'
import { apiUrl, server } from '@/test/msw-server'
import { fitCoinLabel } from './lib/coin-label'
import { orderCurrencies } from './lib/currencies'
import { packCoins } from './lib/pack-coins'
import { splitSpending } from './lib/spending'
import type { CurrencySummary, Dashboard, DashboardWallet } from './services/dashboard.service'

const wallet = (name: string, balance: number, extra: Partial<DashboardWallet> = {}): DashboardWallet => ({
  walletId: name,
  name,
  currencyCode: 'USD',
  balance,
  type: 'Daily',
  purpose: null,
  icon: 'landmark',
  color: '#3B82F6',
  ...extra,
})
const BANK = wallet('Banco', 1284.6)
const CASH = wallet('Efectivo', 100.15)
const FUND = wallet('Fondo', 2000, { type: 'Savings', purpose: 'EmergencyFund' })

const spent = (name: string, amount: number) => ({ categoryId: name, name, icon: 'tag', color: '#22C55E', amount })
const currency = (extra: Partial<CurrencySummary> = {}): CurrencySummary => ({
  currency: 'USD',
  balance: 0,
  owed: 0,
  remaining: 0,
  saved: 0,
  debts: [],
  spent: 0,
  categories: [],
  ...extra,
})
const visa = (date: string, amount: number, isOverdue = false): Dashboard['upcoming'][number] => ({
  kind: 'CreditPayment',
  date,
  isOverdue,
  amounts: [{ currency: 'USD', amount }],
  paymentMethod: { paymentMethodId: 'visa', name: 'Visa' },
})
const plan = (name: string, amount: number, date: string, type: 'Expense' | 'Income' = 'Expense'): Dashboard['upcoming'][number] => ({
  kind: 'Planned',
  date,
  isOverdue: date < '2026-12-28',
  amounts: [{ currency: 'USD', amount }],
  planned: {
    transactionId: name,
    description: name,
    type,
    category: { categoryId: name, name, icon: 'tag', color: '#22C55E' },
  },
})

const DECEMBER: Dashboard = {
  today: '2026-12-28',
  currencies: [
    currency({
      balance: 1384.75,
      owed: 412.38,
      remaining: 972.37,
      saved: 2000,
      debts: [{ paymentMethodId: 'visa', name: 'Visa', amount: 412.38 }],
      spent: 832.48,
      categories: [spent('Vivienda', 420.1), spent('Víveres', 412.38)],
    }),
  ],
  upcoming: [
    plan('Consulta', 40, '2026-12-26'),
    plan('Sueldo', 1450, '2026-12-30', 'Income'),
    visa('2027-01-05', 250.67),
    plan('Arriendo', 420, '2027-01-10'),
    visa('2027-02-05', 161.71),
  ],
  wallets: [BANK, CASH, FUND],
}
const NOTHING_YET: Dashboard = { ...DECEMBER, currencies: [currency()], upcoming: [], wallets: [wallet('Banco', 0)] }

function apiHas(dashboard: Dashboard) {
  server.use(
    http.get(apiUrl('/dashboard'), ({ request }) =>
      // The day of the person, not the one of the server.
      new URL(request.url).searchParams.get('today') === '2026-12-28'
        ? HttpResponse.json(dashboard)
        : apiError(400, 'ValidationError'),
    ),
    http.get(apiUrl('/wallets'), () => HttpResponse.json([])),
    http.get(apiUrl('/categories'), () => HttpResponse.json([])),
    http.get(apiUrl('/methods'), () => HttpResponse.json([])),
    http.get(apiUrl('/transactions'), () => HttpResponse.json([])),
  )
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 20) })
  return () => {
    vi.useRealTimers()
  }
})

describe('the home screen', () => {
  it('says what is left once the debts are paid', async () => {
    apiHas(DECEMBER)
    openSignedIn('/inicio')
    expect(await screen.findByRole('heading', { name: 'Te quedan' })).toBeInTheDocument()
    expect(screen.getByText('$972.37')).toBeInTheDocument()
    expect(screen.getByText('Tienes 1,384.75 y debes 412.38 en Visa.')).toBeInTheDocument()
  })

  it('says it plainly when more is owed than there is', async () => {
    apiHas({ ...DECEMBER, currencies: [currency({ balance: 100, owed: 150, remaining: -50 })] })
    openSignedIn('/inicio')
    expect(await screen.findByRole('heading', { name: 'Te faltan' })).toBeInTheDocument()
    expect(screen.getByText('$50.00')).toBeInTheDocument()
  })

  it('shows this month by category, without the plans, and opens each one', async () => {
    apiHas(DECEMBER)
    const router = openSignedIn('/inicio')
    const coins = await screen.findByRole('list', { name: 'Gasto de diciembre por categoría' })
    expect(within(coins).getAllByRole('link').map((coin) => coin.getAttribute('aria-label'))).toEqual([
      'Vivienda 420.10',
      'Víveres 412.38',
    ])
    expect(within(screen.getByRole('region', { name: 'Gasto del mes' })).getByText('832.48')).toBeInTheDocument()

    fireEvent.click(within(coins).getByRole('link', { name: /Vivienda/ }))
    await waitFor(() => expect(router.state.location.search).toBe('?categoria=Vivienda'))
    expect(router.state.location.pathname).toBe('/movimientos')
  })

  it('keeps the small categories in a pile that opens', async () => {
    const categories = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((name, index) => spent(name, 100 - index * 10))
    apiHas({ ...DECEMBER, currencies: [currency({ spent: 490, categories })] })
    openSignedIn('/inicio')
    fireEvent.click(await screen.findByRole('button', { name: /2 más.*90\.00/ }))
    const rest = await screen.findByRole('dialog', { name: 'También en diciembre' })
    expect(within(rest).getAllByRole('link').map((row) => row.textContent)).toEqual(['F50.00', 'G40.00'])
  })

  it('puts together what was planned and what is owed, the first one first', async () => {
    apiHas(DECEMBER)
    openSignedIn('/inicio')
    const items = within(await screen.findByRole('region', { name: 'Lo que viene' })).getAllByRole('link')
    const texts = items.map((item) => item.textContent)
    expect(texts[0]).toMatch(/^Consulta .*era para el 26/)
    expect(texts[1]).toBe('Sueldo miércoles 30 +1,450.00')
    expect(texts[2]).toBe('Pago de Visa 5 de enero 250.67')
    expect(texts[3]).toBe('Arriendo 10 de enero 420.00')
    expect(texts[4]).toBe('Pago de Visa 5 de febrero 161.71')
    expect(items[0]).toHaveAttribute('href', expect.stringMatching(/\/confirmar$/))
    expect(items[2]).toHaveAttribute('href', '/movimientos/pagar?metodo=visa')
  })

  it('warns about a payment that is late', async () => {
    apiHas({ ...DECEMBER, upcoming: [visa('2026-12-05', 80, true)] })
    openSignedIn('/inicio')
    expect(await screen.findByText(/venció el 5 de diciembre/)).toHaveClass('text-exceso')
  })

  it('guides someone new, and someone who has not spent yet', async () => {
    apiHas({ ...DECEMBER, currencies: [], upcoming: [], wallets: [] })
    openSignedIn('/inicio')
    expect(await screen.findByRole('link', { name: 'Crear cuenta' })).toHaveAttribute('href', '/cuentas/nueva')
  })

  it('invites to record the first expense of the month', async () => {
    apiHas(NOTHING_YET)
    openSignedIn('/inicio')
    expect(await screen.findByText('Aún no gastas en diciembre')).toBeInTheDocument()
    expect(screen.getByText(/no debes nada a crédito/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Planifica un gasto o un ingreso' })).toBeInTheDocument()
  })

  it('shows no figure at all when it did not load', async () => {
    apiHas(DECEMBER)
    server.use(http.get(apiUrl('/dashboard'), () => apiError(400, 'Some.Error'), { once: true }))
    openSignedIn('/inicio')
    await screen.findByText('No pudimos cargar tu inicio')
    expect(screen.queryByText('Te quedan')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('$972.37')).toBeInTheDocument()
  })

  it('keeps currencies apart', async () => {
    apiHas({
      ...DECEMBER,
      currencies: [
        currency({ currency: 'CHF', saved: 5 }),
        currency({ currency: 'EUR', owed: 20, remaining: -20, spent: 20, categories: [spent('Viajes', 20)] }),
        ...DECEMBER.currencies,
      ],
    })
    openSignedIn('/inicio')
    expect(await screen.findByText('$972.37')).toBeInTheDocument()
    expect(screen.getByText('Te faltan 20.00 EUR')).toBeInTheDocument()
    expect(screen.queryByText(/0\.00 CHF/)).not.toBeInTheDocument()
    expect(screen.getByText('2,000.00 y 5.00 CHF')).toBeInTheDocument()
    expect(screen.getByText('832.48 y 20.00 EUR')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Viajes/ })).not.toBeInTheDocument()
  })
})

describe('orderCurrencies', () => {
  it('puts first the one of the first everyday account, or leaves them as they come', () => {
    const currencies = [currency({ currency: 'EUR' }), currency()]
    const codes = (wallets: DashboardWallet[]) =>
      orderCurrencies({ ...DECEMBER, currencies, wallets }).map((item) => item.currency)
    expect(codes([FUND, BANK])).toEqual(['USD', 'EUR'])
    expect(codes([FUND])).toEqual(['EUR', 'USD'])
  })
})

describe('the dashboard key', () => {
  it('goes with the transactions, so any change to them refreshes the figures', () => {
    expect(queryKeys.dashboard('2026-12-28').slice(0, 1)).toEqual(queryKeys.transactions())
  })
})

describe('splitSpending', () => {
  it('never makes a pile of one', () => {
    const six = ['A', 'B', 'C', 'D', 'E', 'F'].map((name) => spent(name, 1))
    expect(splitSpending(six, 5).rest).toHaveLength(0)
    expect(splitSpending(six, 4).rest).toHaveLength(2)
  })
})

describe('packCoins', () => {
  const SPACES = [
    { width: 274, height: 249, minRadius: 34 },
    { width: 344, height: 312, minRadius: 34 },
    { width: 494, height: 414, minRadius: 34 },
  ]
  const CASES = {
    even: [100, 100, 100, 100, 100, 100],
    'one takes almost all': [5000, 20, 10, 5, 2, 1],
    december: [420, 238.1, 186.29, 160.77, 131.65, 96],
    eight: [420, 238.1, 160.77, 131.65, 96, 89.9, 71.4, 24.99],
    alone: [3],
    two: [900, 1],
  }

  it.each(Object.entries(CASES))('fits without overlaps: %s', (_, amounts) => {
    for (const space of SPACES) {
      const coins = packCoins(amounts, space)
      expect(coins).toHaveLength(amounts.length)
      coins.forEach((coin, index) => {
        expect(coin.radius).toBeGreaterThanOrEqual(space.minRadius)
        expect(coin.x - coin.radius).toBeGreaterThanOrEqual(-0.01)
        expect(coin.y - coin.radius).toBeGreaterThanOrEqual(-0.01)
        expect(coin.x + coin.radius).toBeLessThanOrEqual(space.width + 0.01)
        expect(coin.y + coin.radius).toBeLessThanOrEqual(space.height + 0.01)
        for (const other of coins.slice(index + 1)) {
          expect(Math.hypot(coin.x - other.x, coin.y - other.y)).toBeGreaterThanOrEqual(coin.radius + other.radius)
        }
      })
    }
  })

  it('gives each coin an area in proportion to its amount', () => {
    const [big, small] = packCoins([400, 200], SPACES[1])
    expect(big.radius ** 2 / small.radius ** 2).toBeCloseTo(2)
  })
})

describe('fitCoinLabel', () => {
  it('shortens, breaks in two or leaves out a name that does not fit', () => {
    expect(fitCoinLabel('Transporte y vehículos', '96.00', 40).lines).toEqual(['Transporte'])
    expect(fitCoinLabel('Servicios básicos', '71.40', 48).lines).toEqual(['Servicios', 'básicos'])
    expect(fitCoinLabel('Restaurantes y delivery', '34.07', 34).lines).toEqual([])
  })
})
