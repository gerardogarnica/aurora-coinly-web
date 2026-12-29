import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, expect, it, vi } from 'vitest'
import { apiError, openSignedIn } from '@/test/app'
import { apiUrl, server } from '@/test/msw-server'
import type { PaymentMethod } from './services/methods.service'
import type { Transaction } from '@/features/transactions/services/transactions.service'
import type { Wallet, WalletOperation } from './services/wallets.service'

const wallet = (id: string, name: string, balance: number, extra: Partial<Wallet> = {}): Wallet => ({
  walletId: id,
  name,
  currencyCode: 'USD',
  balance,
  type: 'Daily',
  purpose: null,
  allowNegative: false,
  icon: 'landmark',
  color: '#8FB8FF',
  canArchive: false,
  isArchived: false,
  notes: null,
  openedOn: '2026-11-01',
  lastOperationOn: '2026-12-28',
  ...extra,
})

const BANK = wallet('bank', 'Cuenta corriente', 1299.6)
const CASH = wallet('cash', 'Efectivo', 62.1)
const FUND = wallet('fund', 'Fondo', 2000, { type: 'Savings', purpose: 'EmergencyFund' })
const OLD = wallet('old', 'Cuenta vieja', 0, { isArchived: true })

const DEBIT: PaymentMethod = {
  paymentMethodId: 'debit',
  name: 'Débito',
  type: 'Immediate',
  isDefault: true,
  wallet: { walletId: 'bank', name: 'Cuenta corriente', type: 'Daily', icon: 'landmark', color: '#8FB8FF', currencyCode: 'USD' },
  statementCutoffDay: null,
  suggestedPaymentDay: null,
  isArchived: false,
  notes: null,
}
const VISA: PaymentMethod = {
  ...DEBIT,
  paymentMethodId: 'visa',
  name: 'Visa',
  type: 'Credit',
  isDefault: false,
  wallet: null,
  statementCutoffDay: 20,
  suggestedPaymentDay: 5,
}

const pending = (id: string, amount: number, maxPaymentDate: string, method = VISA) =>
  ({
    transactionId: id,
    amount,
    currency: 'USD',
    maxPaymentDate,
    paymentMethod: { paymentMethodId: method.paymentMethodId, name: method.name, type: method.type },
  }) as Transaction

const operation = (id: string, extra: Partial<WalletOperation>): WalletOperation => ({
  operationId: id,
  type: 'Expense',
  description: 'Internet',
  date: '2026-12-23',
  amount: -32,
  transactionId: null,
  counterpartWallet: null,
  ...extra,
})

const HISTORY = [
  operation('1', { type: 'InitialBalance', description: 'Initial balance', date: '2026-12-01', amount: 2000 }),
  operation('2', {
    type: 'Transfer',
    description: 'Transfer',
    date: '2026-12-22',
    amount: -100,
    counterpartWallet: { walletId: 'fund', name: 'Fondo' },
  }),
  operation('3', {}),
]

function apiHas({ wallets = [BANK, CASH, FUND, OLD], methods = [DEBIT, VISA], due = [] as Transaction[] } = {}) {
  server.use(
    http.get(apiUrl('/wallets'), () => HttpResponse.json(wallets)),
    http.get(apiUrl('/methods'), () => HttpResponse.json(methods)),
    http.get(apiUrl('/transactions'), () => HttpResponse.json(due)),
    http.get(apiUrl('/wallets/:id/history'), () => HttpResponse.json(HISTORY)),
  )
}

const button = (name: string | RegExp) => screen.findByRole('button', { name })

beforeEach(() => {
  // Only the clock: the queries still need real timers.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 20) })
  return () => {
    vi.useRealTimers()
  }
})

it('groups the active accounts and adds them up', async () => {
  apiHas()
  openSignedIn('/cuentas')

  const list = await screen.findByRole('region', { name: 'Tus cuentas' })
  const row = await within(list).findByRole('link', { name: /Cuenta corriente/ })
  await waitFor(() => expect(row).toHaveTextContent('Paga con Débito'))
  expect(within(list).getByRole('link', { name: /Fondo/ })).toHaveTextContent('Emergencias')
  expect(within(list).getByText('Cuenta vieja').closest('details')).toHaveTextContent('Archivadas (1)')
  expect(screen.getByText('1,361.70')).toBeInTheDocument()
})

it('does not add dollars and euros together', async () => {
  apiHas({ wallets: [BANK, wallet('euro', 'Cuenta europea', 50, { currencyCode: 'EUR' })] })
  openSignedIn('/cuentas')
  await screen.findByText('50.00 EUR')
  expect(screen.queryByText('1,349.60')).not.toBeInTheDocument()
})

it('explains a failed load and tries again', async () => {
  apiHas()
  server.use(http.get(apiUrl('/wallets'), () => apiError(400, 'Some.Error'), { once: true }))
  openSignedIn('/cuentas')

  await screen.findByText('No pudimos cargar tus cuentas')
  fireEvent.click(await button('Reintentar'))
  await screen.findByRole('link', { name: /Cuenta corriente.*Paga con/ })
})

it('shows the history of an account by day, in Spanish, and another month', async () => {
  apiHas()
  const asked: string[] = []
  server.use(
    http.get(apiUrl('/wallets/bank/history'), ({ request }) => {
      const { searchParams } = new URL(request.url)
      asked.push(`${searchParams.get('dateFrom')} ${searchParams.get('dateTo')}`)
      return HttpResponse.json(searchParams.get('dateFrom') === '2026-12-01' ? HISTORY : [])
    }),
  )
  openSignedIn('/cuentas/bank')

  const history = await screen.findByRole('region', { name: 'Historial de Cuenta corriente' })
  await within(history).findByText('Internet')
  expect(within(history).getAllByRole('heading', { level: 3 }).map((day) => day.textContent)).toEqual([
    'Miércoles 23',
    'Martes 22',
    'Martes 1',
  ])
  expect(within(history).getByText('A Fondo')).toBeInTheDocument()
  expect(within(history).getByText('Saldo inicial')).toBeInTheDocument()
  expect(within(history).getByText('−32.00')).toBeInTheDocument()
  expect(within(history).getByText(/2,000\.00/)).toHaveTextContent('+2,000.00')

  fireEvent.click(within(history).getByRole('button', { name: /Diciembre/ }))
  fireEvent.click(await button('Noviembre'))
  await within(history).findByText('Sin movimientos este mes.')
  expect(asked).toEqual(['2026-12-01 2026-12-31', '2026-11-01 2026-11-30'])
})

it('says when an account is gone', async () => {
  apiHas()
  openSignedIn('/cuentas/nope')
  await screen.findByText('Esa cuenta ya no existe')
})

it('adds up what each payment date of a credit method takes', async () => {
  apiHas({
    due: [
      pending('1', 216.6, '2027-01-05'),
      pending('2', 34.07, '2027-01-05'),
      pending('3', 161.71, '2027-02-05'),
      pending('4', 10, '2026-12-05'),
      pending('5', 999, '2027-01-05', { ...VISA, paymentMethodId: 'other' }),
    ],
  })
  openSignedIn('/cuentas/metodos')

  const visa = await screen.findByRole('region', { name: 'Visa' })
  await within(visa).findByText('250.67')
  expect(within(visa).getAllByRole('listitem').map((due) => due.textContent)).toEqual([
    'Tocaba pagar el 5 de diciembreYa venció10.00Pagar',
    'Pagas el 5 de eneroYa cerró250.67',
    'Pagas el 5 de febreroSuma compras hasta el 19 de enero161.71',
  ])
})

it('says so when nothing is owed', async () => {
  apiHas()
  openSignedIn('/cuentas/metodos')
  await screen.findByText('No debes nada. Lo que compres hoy lo pagas el 5 de febrero.')
})

it('changes the default method', async () => {
  const methods = [DEBIT, VISA]
  apiHas({ methods })
  server.use(
    http.put(apiUrl('/methods/visa/default'), () => {
      methods.splice(0, 2, { ...DEBIT, isDefault: false }, { ...VISA, isDefault: true })
      return new HttpResponse(null, { status: 202 })
    }),
  )
  openSignedIn('/cuentas/metodos')

  fireEvent.click(await button('Acciones de Visa'))
  fireEvent.click(await button('Predeterminar'))
  const visa = await screen.findByRole('region', { name: 'Visa' })
  await within(visa).findByText('Predeterminado')
  expect(screen.getAllByText('Predeterminado')).toHaveLength(1)
})

it('archives a method after asking, and reactivates it', async () => {
  const methods = [DEBIT, VISA]
  apiHas({ methods })
  const archived = (isArchived: boolean) => () => {
    methods[1] = { ...VISA, isArchived }
    return new HttpResponse(null, { status: 202 })
  }
  server.use(
    http.put(apiUrl('/methods/visa/archive'), archived(true)),
    http.put(apiUrl('/methods/visa/reactivate'), archived(false)),
  )
  openSignedIn('/cuentas/metodos')

  fireEvent.click(await button('Acciones de Visa'))
  fireEvent.click(await button('Archivar'))
  const sheet = await screen.findByRole('dialog', { name: '¿Archivar Visa?' })
  fireEvent.click(within(sheet).getByRole('button', { name: 'Archivar' }))

  fireEvent.click(await button('Reactivar Visa'))
  await screen.findByRole('region', { name: 'Visa' })
})

it('transfers between two accounts', async () => {
  apiHas()
  const bodies: unknown[] = []
  server.use(
    http.post(apiUrl('/wallets/transfer'), async ({ request }) => {
      bodies.push(await request.json())
      return new HttpResponse(null, { status: 202 })
    }),
  )
  const router = openSignedIn('/cuentas/transferir?desde=cash')

  // From the everyday money to the savings, unless told otherwise.
  await button(/Sale de\s*Efectivo/)
  fireEvent.click(await button(/Entra en\s*Fondo/))
  const sheet = await screen.findByRole('dialog', { name: '¿A dónde entra?' })
  fireEvent.click(within(sheet).getByRole('button', { name: /Cuenta corriente/ }))

  fireEvent.click(await button('Transferir'))
  await screen.findByText('Escribe cuánto quieres mover')

  fireEvent.change(screen.getByLabelText('¿Cuánto mueves?'), { target: { value: '12,5' } })
  expect(await button(/Sale de\s*Efectivo/)).toHaveTextContent('quedará en 49.60')
  expect(await button(/Entra en\s*Cuenta corriente/)).toHaveTextContent('quedará en 1,312.10')
  fireEvent.click(await button('Transferir 12.50'))

  await waitFor(() => expect(router.state.location.pathname).toBe('/cuentas/cash'))
  expect(bodies).toEqual([
    { sourceWalletId: 'cash', destinationWalletId: 'bank', amount: 12.5, transferredOn: '2026-12-28' },
  ])
})

it('stops a transfer the account cannot cover, and swaps the accounts', async () => {
  apiHas()
  openSignedIn('/cuentas/transferir?desde=cash')

  fireEvent.change(await screen.findByLabelText('¿Cuánto mueves?'), { target: { value: '100' } })
  expect(await screen.findByRole('alert')).toHaveTextContent('No alcanza: en Efectivo hay 62.10')
  // No handler for the request: sending it would fail the test.
  fireEvent.click(await button('Transferir 100.00'))

  fireEvent.click(await button('Intercambiar las cuentas'))
  await button(/Sale de\s*Fondo/)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('shows why the API refused a transfer', async () => {
  apiHas()
  server.use(http.post(apiUrl('/wallets/transfer'), () => apiError(400, 'Wallet.InsufficientFunds')))
  openSignedIn('/cuentas/transferir')

  fireEvent.change(await screen.findByLabelText('¿Cuánto mueves?'), { target: { value: '5' } })
  fireEvent.click(await button('Transferir 5.00'))
  expect(await screen.findByRole('alert')).toHaveTextContent('No hay saldo suficiente')
})

it('needs two accounts to transfer', async () => {
  apiHas({ wallets: [BANK] })
  openSignedIn('/cuentas/transferir')
  await screen.findByText('Necesitas al menos dos cuentas')
})

/** Declares a write and collects what it receives. */
function apiAccepts(method: 'post' | 'put', path: string, response: unknown = null) {
  const bodies: unknown[] = []
  server.use(
    http[method](apiUrl(path), async ({ request }) => {
      const text = await request.text()
      bodies.push(text && JSON.parse(text))
      return response === null ? new HttpResponse(null, { status: 202 }) : HttpResponse.json(response, { status: 201 })
    }),
  )
  return bodies
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

it('creates an everyday account and opens it', async () => {
  apiHas()
  const bodies = apiAccepts('post', '/wallets', 'bank')
  const router = openSignedIn('/cuentas/nueva')

  fireEvent.click(await button('Crear cuenta'))
  await screen.findByText('Escribe un nombre')
  expect(screen.getByText('Escribe cuánto hay, aunque sea 0')).toBeInTheDocument()

  type('Nombre', 'Banco')
  type('¿Cuánto hay hoy?', '1,250.5')
  fireEvent.click(screen.getByRole('switch', { name: /Puede quedar en negativo/ }))
  fireEvent.click(await button('Cambiar color e icono'))
  const sheet = await screen.findByRole('dialog', { name: 'Color e icono' })
  fireEvent.click(within(sheet).getByRole('button', { name: 'Verde' }))
  fireEvent.click(within(sheet).getByRole('button', { name: 'Billete' }))
  fireEvent.click(within(sheet).getByRole('button', { name: 'Listo' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  fireEvent.click(await button('Crear cuenta'))

  await waitFor(() => expect(router.state.location.pathname).toBe('/cuentas/bank'))
  expect(bodies).toEqual([
    {
      name: 'Banco',
      type: 'Daily',
      purpose: null,
      allowNegative: true,
      amount: 1250.5,
      currencyCode: 'USD',
      openedOn: '2026-12-28',
      icon: 'banknote',
      color: '#22C55E',
      notes: null,
    },
  ])
})

it('asks what a savings account is for, and never lets it go below zero', async () => {
  apiHas()
  const bodies = apiAccepts('post', '/wallets', 'fund')
  openSignedIn('/cuentas/nueva')

  fireEvent.click(await screen.findByRole('switch', { name: /Puede quedar en negativo/ }))
  fireEvent.click(await button('Ahorro'))
  expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  type('Nombre', 'Viaje')
  type('¿Cuánto hay hoy?', '0')
  fireEvent.click(await button('Crear cuenta'))
  await screen.findByText('Elige para qué ahorras')

  fireEvent.click(screen.getByRole('radio', { name: /Meta concreta/ }))
  fireEvent.click(await button('Crear cuenta'))
  await waitFor(() => expect(bodies).toHaveLength(1))
  expect(bodies[0]).toMatchObject({ type: 'Savings', purpose: 'SpecificGoal', allowNegative: false, icon: 'target' })
})

it('edits an account', async () => {
  apiHas({ wallets: [{ ...FUND, notes: 'No tocar' }] })
  const bodies = apiAccepts('put', '/wallets/fund')
  const router = openSignedIn('/cuentas/fund/editar')

  await screen.findByLabelText('Nombre')
  type('Nombre', 'Colchón')
  expect(screen.queryByText(/dejará de contar/)).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('radio', { name: /Gastos ocasionales/ }))
  await screen.findByText(/dejará de contar/)
  fireEvent.click(await button('Guardar cambios'))

  await waitFor(() => expect(router.state.location.pathname).toBe('/cuentas/fund'))
  expect(bodies).toEqual([
    {
      name: 'Colchón',
      purpose: 'OccasionalExpenses',
      allowNegative: false,
      icon: 'landmark',
      color: '#8FB8FF',
      notes: 'No tocar',
    },
  ])
})

it('says what is missing to archive an account', async () => {
  apiHas()
  openSignedIn('/cuentas/bank/editar')

  await screen.findByText('Hay 1,299.60')
  await screen.findByText('Sale de aquí: Débito')
  expect(screen.queryByRole('button', { name: 'Archivar cuenta' })).not.toBeInTheDocument()
})

it('archives an account after asking, and reactivates it from the list', async () => {
  const empty = wallet('empty', 'Vacía', 0, { canArchive: true })
  const wallets = [BANK, empty]
  apiHas({ wallets })
  const archived = (isArchived: boolean) => () => {
    wallets[1] = { ...empty, isArchived }
    return new HttpResponse(null, { status: 202 })
  }
  server.use(
    http.put(apiUrl('/wallets/empty/archive'), archived(true)),
    http.put(apiUrl('/wallets/empty/reactivate'), archived(false)),
  )
  const router = openSignedIn('/cuentas/empty/editar')

  fireEvent.click(await button('Archivar cuenta'))
  const sheet = await screen.findByRole('dialog', { name: '¿Archivar Vacía?' })
  fireEvent.click(within(sheet).getByRole('button', { name: 'Archivar' }))

  await waitFor(() => expect(router.state.location.pathname).toBe('/cuentas'))
  fireEvent.click(await button('Reactivar Vacía'))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Reactivar Vacía' })).not.toBeInTheDocument())
})

it('goes back to the list when the account to edit is archived', async () => {
  apiHas()
  const router = openSignedIn('/cuentas/old/editar')
  await waitFor(() => expect(router.state.location.pathname).toBe('/cuentas'))
})

it('adjusts a balance and shows the difference first', async () => {
  // At noon, the API's day and Ecuador's are the same.
  vi.setSystemTime(new Date(2026, 11, 28, 12))
  apiHas()
  const bodies = apiAccepts('put', '/wallets/bank/balance')
  const router = openSignedIn('/cuentas/bank/ajustar')

  await screen.findByLabelText('¿Cuánto hay de verdad?')
  type('¿Cuánto hay de verdad?', '1,299.60')
  expect(await screen.findByRole('alert')).toHaveTextContent('Coinly ya tiene ese saldo')

  type('¿Cuánto hay de verdad?', '1296.2')
  await screen.findByText('−3.40')
  type('¿Por qué cambió?', ' Comisión ')
  fireEvent.click(await button('Ayer'))
  fireEvent.click(await button('Dejar en 1,296.20'))

  await waitFor(() => expect(router.state.location.pathname).toBe('/cuentas/bank'))
  expect(bodies).toEqual([{ balance: 1296.2, adjustedOn: '2026-12-27', notes: 'Comisión' }])
})

it('does not offer yesterday when the API would refuse it', async () => {
  apiHas()
  openSignedIn('/cuentas/bank/ajustar')
  await screen.findByLabelText('¿Cuánto hay de verdad?')
  expect(screen.queryByRole('button', { name: 'Ayer' })).not.toBeInTheDocument()
})

it('lets an account with an overdraft go below zero', async () => {
  apiHas({ wallets: [{ ...BANK, allowNegative: true }] })
  const bodies = apiAccepts('put', '/wallets/bank/balance')
  openSignedIn('/cuentas/bank/ajustar')

  await screen.findByLabelText('¿Cuánto hay de verdad?')
  type('¿Cuánto hay de verdad?', '20')
  fireEvent.click(screen.getByRole('switch', { name: /Está en negativo/ }))
  fireEvent.click(await button('Dejar en −20.00'))
  await waitFor(() => expect(bodies).toEqual([{ balance: -20, adjustedOn: '2026-12-28', notes: null }]))
})

it('creates a method that pays from an everyday account', async () => {
  apiHas()
  const bodies = apiAccepts('post', '/methods', 'new')
  const router = openSignedIn('/cuentas/metodos/nuevo?cuenta=cash')

  await screen.findByRole('group', { name: 'Tipo de método' })
  expect(screen.getByRole('radio', { name: /Efectivo/ })).toBeChecked()
  expect(screen.queryByRole('radio', { name: /Fondo/ })).not.toBeInTheDocument()
  type('Nombre', 'Billetes')
  fireEvent.click(screen.getByRole('switch', { name: /Usar por defecto/ }))
  fireEvent.click(await button('Crear método'))

  await waitFor(() => expect(router.state.location.pathname).toBe('/cuentas/metodos'))
  expect(bodies).toEqual([
    {
      name: 'Billetes',
      type: 'Immediate',
      isDefault: true,
      walletId: 'cash',
      statementCutoffDay: null,
      suggestedPaymentDay: null,
      notes: null,
    },
  ])
})

it('explains the days of a credit card with real dates', async () => {
  apiHas({ methods: [] })
  const bodies = apiAccepts('post', '/methods', 'new')
  openSignedIn('/cuentas/metodos/nuevo')

  fireEvent.click(await button('Crédito'))
  await screen.findByText('Lo que compres hoy lo pagas el 5 de febrero.')
  fireEvent.change(screen.getByLabelText('Día de corte'), { target: { value: '30' } })
  await screen.findByText('Lo que compres hoy lo pagas el 5 de enero.')
  // The first method is always the default one.
  expect(screen.queryByRole('switch')).not.toBeInTheDocument()

  type('Nombre', 'Visa')
  fireEvent.click(await button('Crear método'))
  await waitFor(() => expect(bodies).toHaveLength(1))
  expect(bodies[0]).toMatchObject({ type: 'Credit', walletId: null, statementCutoffDay: 30, suggestedPaymentDay: 5 })
})

it('edits a method without losing its notes', async () => {
  apiHas({ methods: [DEBIT, { ...VISA, notes: 'Del banco' }] })
  const bodies = apiAccepts('put', '/methods/visa')
  openSignedIn('/cuentas/metodos/visa/editar')

  await screen.findByText('Las compras que ya registraste conservan su fecha de pago.')
  type('Nombre', 'Visa Oro')
  fireEvent.click(await button('Pago: un día después'))
  fireEvent.click(await button('Guardar cambios'))
  await waitFor(() =>
    expect(bodies).toEqual([
      { name: 'Visa Oro', walletId: null, statementCutoffDay: 20, suggestedPaymentDay: 6, notes: 'Del banco' },
    ]),
  )
})

it('takes someone new from no accounts to the first method', async () => {
  apiHas({ wallets: [], methods: [] })
  openSignedIn('/cuentas/metodos/nuevo')

  await screen.findByText(/Primero necesitas una cuenta del día a día/)
  expect(await button('Crear método')).toBeDisabled()
  fireEvent.click(screen.getByRole('link', { name: 'Crear cuenta' }))
  await screen.findByRole('heading', { name: 'Nueva cuenta' })
})
