import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Transaction } from '@/features/transactions/services/transactions.service'
import type { Wallet } from '@/features/wallets/services/wallets.service'
import { apiError, openSignedIn } from '@/test/app'
import { apiUrl, server } from '@/test/msw-server'
import { getAvailable } from './lib/available'
import { fitCoinLabel } from './lib/coin-label'
import { packCoins } from './lib/pack-coins'
import { getSpending, splitSpending } from './lib/spending'

const wallet = (id: string, balance: number, extra: Partial<Wallet> = {}) =>
  ({
    walletId: id,
    name: id,
    currencyCode: 'USD',
    balance,
    type: 'Daily',
    purpose: null,
    icon: 'landmark',
    color: '#3B82F6',
    isArchived: false,
    ...extra,
  }) as Wallet
const BANK = wallet('Banco', 1284.6)
const CASH = wallet('Efectivo', 100.15)
const FUND = wallet('Fondo', 2000, { type: 'Savings', purpose: 'EmergencyFund' })

let count = 0
const expense = (categoryName: string, amount: number, extra: Partial<Transaction> = {}) =>
  ({
    transactionId: `t${count++}`,
    description: categoryName,
    amount,
    currency: 'USD',
    transactionDate: '2026-12-10',
    maxPaymentDate: '2026-12-10',
    paymentDate: null,
    type: 'Expense',
    status: 'Paid',
    isOverdue: false,
    category: { categoryId: categoryName, categoryName, subcategoryId: 's', subcategoryName: 'S', icon: 'tag', color: '#22C55E' },
    paymentMethod: { paymentMethodId: 'debit', name: 'Débito', type: 'Immediate' },
    wallet: null,
    notes: null,
    ...extra,
  }) as Transaction
const onVisa = (amount: number, maxPaymentDate: string) =>
  expense('Víveres', amount, {
    status: 'Pending',
    maxPaymentDate,
    paymentMethod: { paymentMethodId: 'visa', name: 'Visa', type: 'Credit' },
  })
const plan = (name: string, amount: number, transactionDate: string, extra: Partial<Transaction> = {}) =>
  expense(name, amount, { status: 'Planned', transactionDate, paymentMethod: null, ...extra })

const DECEMBER = [
  expense('Vivienda', 420),
  expense('Vivienda', 0.1),
  onVisa(216.6, '2027-01-05'),
  onVisa(34.07, '2027-01-05'),
  onVisa(161.71, '2027-02-05'),
  plan('Consulta', 40, '2026-12-26'),
  plan('Sueldo', 1450, '2026-12-30', { type: 'Income' }),
  plan('Arriendo', 420, '2027-01-10'),
]

function apiHas(transactions: Transaction[], wallets: Wallet[] = [BANK, CASH, FUND]) {
  server.use(
    http.get(apiUrl('/wallets'), () => HttpResponse.json(wallets)),
    http.get(apiUrl('/categories'), () => HttpResponse.json([])),
    http.get(apiUrl('/methods'), () => HttpResponse.json([])),
    http.get(apiUrl('/transactions'), ({ request }) => {
      const { searchParams } = new URL(request.url)
      const [first, last, status] = ['from', 'to', 'st'].map((name) => searchParams.get(name))
      return HttpResponse.json(
        transactions.filter(
          (item) =>
            item.transactionDate >= first! && item.transactionDate <= last! && (!status || item.status === status),
        ),
      )
    }),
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
    // 1,284.60 + 100.15 − 412.38. Savings don't count.
    expect(screen.getByText('$972.37')).toBeInTheDocument()
    expect(screen.getByText('Tienes 1,384.75 y debes 412.38 en Visa.')).toBeInTheDocument()
  })

  it('says it plainly when more is owed than there is', async () => {
    apiHas([onVisa(150, '2027-01-05')], [wallet('Banco', 100)])
    openSignedIn('/inicio')
    expect(await screen.findByRole('heading', { name: 'Te faltan' })).toBeInTheDocument()
    expect(screen.getByText('$50.00')).toBeInTheDocument()
  })

  it('shows this month by category, without the plans, and opens each one', async () => {
    apiHas(DECEMBER)
    const router = openSignedIn('/inicio')
    const coins = await screen.findByRole('list', { name: 'Gasto de diciembre por categoría' })
    expect(within(coins).getAllByRole('link').map((coin) => coin.getAttribute('aria-label'))).toEqual([
      'Vivienda: 420.10',
      'Víveres: 412.38',
    ])
    expect(within(screen.getByRole('region', { name: 'Gasto del mes' })).getByText('832.48')).toBeInTheDocument()

    fireEvent.click(within(coins).getByRole('link', { name: /Vivienda/ }))
    await waitFor(() => expect(router.state.location.search).toBe('?categoria=Vivienda'))
    expect(router.state.location.pathname).toBe('/movimientos')
  })

  it('keeps the small categories in a pile that opens', async () => {
    apiHas(['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((name, index) => expense(name, 100 - index * 10)))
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
    apiHas([onVisa(80, '2026-12-05')])
    openSignedIn('/inicio')
    expect(await screen.findByText(/venció el 5 de diciembre/)).toHaveClass('text-exceso')
  })

  it('guides someone new, and someone who has not spent yet', async () => {
    apiHas([], [])
    openSignedIn('/inicio')
    expect(await screen.findByRole('link', { name: 'Crear cuenta' })).toHaveAttribute('href', '/cuentas/nueva')
  })

  it('invites to record the first expense of the month', async () => {
    apiHas([])
    openSignedIn('/inicio')
    expect(await screen.findByText('Aún no gastas en diciembre')).toBeInTheDocument()
    expect(screen.getByText(/no debes nada a crédito/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Planifica un gasto o un ingreso' })).toBeInTheDocument()
  })

  it('shows no figure at all when a part of it did not load', async () => {
    apiHas(DECEMBER)
    server.use(http.get(apiUrl('/transactions'), () => apiError(400, 'Some.Error'), { once: true }))
    openSignedIn('/inicio')
    await screen.findByText('No pudimos cargar tu inicio')
    expect(screen.queryByText('Te quedan')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('$972.37')).toBeInTheDocument()
  })
})

describe('getAvailable', () => {
  it('keeps currencies apart, also one that is only owed', () => {
    const euros = { ...onVisa(20, '2027-01-05'), currency: 'EUR' }
    expect(getAvailable([wallet('a', 0.3), wallet('old', 50, { isArchived: true })], [onVisa(0.1, 'x'), euros])).toEqual([
      { currency: 'USD', has: 0.3, owes: 0.1, left: 0.2 },
      { currency: 'EUR', has: 0, owes: 20, left: -20 },
    ])
  })
})

describe('spending', () => {
  it('leaves out plans, voided ones, incomes and other currencies', () => {
    const { categories, total, others } = getSpending(
      [
        expense('A', 10),
        expense('A', 5, { currency: 'EUR' }),
        expense('A', 1, { status: 'Planned' }),
        expense('A', 1, { status: 'Voided' }),
        expense('A', 1, { type: 'Income' }),
      ],
      'USD',
    )
    expect(categories).toHaveLength(1)
    expect([categories[0].amount, total]).toEqual([10, 10])
    expect(others).toEqual([{ currency: 'EUR', amount: 5 }])
  })

  it('never makes a pile of one', () => {
    const six = getSpending(['A', 'B', 'C', 'D', 'E', 'F'].map((name) => expense(name, 1)), 'USD').categories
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
