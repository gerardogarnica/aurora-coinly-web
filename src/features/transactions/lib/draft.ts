import type { Category, Subcategory } from '@/features/categories/services/categories.service'
import { getPaymentDay } from '@/features/wallets/lib/billing-cycle'
import type { PaymentMethod } from '@/features/wallets/services/methods.service'
import type { Wallet } from '@/features/wallets/services/wallets.service'
import { formatMoney, parseMoney } from '@/shared/lib/money'
import { MIN_NAME } from '@/shared/lib/name-schema'
import type { FormOptions } from '../hooks/use-form-options'
import type { NewTransaction, Transaction, TransactionStatus, TransactionType } from '../services/transactions.service'
import { countUses, rankCategories, rankSubcategories } from './ranking'

/** What the person has touched. What they haven't is worked out in `resolveDraft`. */
export interface Draft {
  text: string
  categoryId: string | null
  subcategoryId: string | null
  /** `undefined` is "not touched"; `null`, "I'll choose it later", only for a planned one. */
  methodId?: string | null
  walletId?: string | null
  day: string
  description: string
  notes: string
}

/** `New` already happened and isn't saved yet. The rest are the states of a saved one. */
export type Stage = 'New' | Exclude<TransactionStatus, 'Voided'>

interface Context {
  type: TransactionType
  stage: Stage
  options: FormOptions
  /** The one being edited. */
  current?: Transaction
}

export interface ResolvedDraft {
  amount: number | null
  currency: string
  /** The most used first. */
  categories: Category[]
  subcategories: Subcategory[]
  category: Category | null
  subcategory: Subcategory | null
  methods: PaymentMethod[]
  wallets: Wallet[]
  method: PaymentMethod | null
  wallet: Wallet | null
  /** The account the money leaves or enters on saving. */
  movedWallet: Wallet | null
  /** When a credit purchase has to be paid. */
  paymentDay: string | null
  /** Why it can't be saved, and whether to say it before the person tries. */
  problem: { text: string; isUrgent: boolean } | null
}

export function createDraft(day: string): Draft {
  return { text: '', categoryId: null, subcategoryId: null, day, description: '', notes: '' }
}

export function draftFrom(transaction: Transaction): Draft {
  return {
    text: formatMoney(transaction.amount),
    categoryId: transaction.category.categoryId,
    subcategoryId: transaction.category.subcategoryId,
    methodId: transaction.paymentMethod?.paymentMethodId ?? null,
    walletId: transaction.wallet?.walletId ?? null,
    day: transaction.transactionDate,
    description: transaction.description,
    notes: transaction.notes ?? '',
  }
}

/** Where money usually comes in: the account of the last income or, without one, the main one. */
function getUsualWallet({ recent, methods }: FormOptions, wallets: Wallet[]): Wallet | null {
  const lastIncome = recent.findLast((transaction) => transaction.type === 'Income' && transaction.wallet)
  const mainId = methods.find((method) => method.isDefault)?.wallet?.walletId
  const find = (id?: string) => wallets.find((wallet) => wallet.walletId === id)
  return (
    find(lastIncome?.wallet?.walletId) ??
    find(mainId) ??
    wallets.find((wallet) => wallet.type === 'Daily') ??
    wallets[0] ??
    null
  )
}

/** Everything the form shows and sends, from what was touched and what is usual for this person. */
export function resolveDraft(draft: Draft, { type, stage, options, current }: Context): ResolvedDraft {
  const uses = countUses(options.recent)
  const categories = rankCategories(
    options.categories
      .filter((category) => category.type === type)
      .map((category) => ({
        ...category,
        // The current subcategory can stay even if it is archived now.
        subcategories: category.subcategories.filter(
          (subcategory) =>
            subcategory.subcategoryId === current?.category.subcategoryId ||
            (!subcategory.isArchived && !category.isArchived),
        ),
      }))
      .filter((category) => category.subcategories.length > 0),
    uses,
  )
  const category = categories.find((item) => item.categoryId === draft.categoryId) ?? null
  const subcategories = category ? rankSubcategories(category.subcategories, uses) : []
  const subcategory =
    subcategories.find((item) => item.subcategoryId === draft.subcategoryId) ?? subcategories[0] ?? null

  const isPlanned = stage === 'Planned'
  const methods = options.methods.filter(
    (method) =>
      method.paymentMethodId === current?.paymentMethod?.paymentMethodId ||
      // What is waiting to be paid can only move to another credit method.
      (!method.isArchived && (stage !== 'Pending' || method.type === 'Credit')),
  )
  const wallets = options.wallets.filter(
    (wallet) => wallet.walletId === current?.wallet?.walletId || !wallet.isArchived,
  )

  let method: PaymentMethod | null = null
  let wallet: Wallet | null = null
  if (type === 'Expense') {
    method = methods.find((item) => item.paymentMethodId === draft.methodId) ?? null
    if (!method && !isPlanned) method = methods.find((item) => item.isDefault) ?? methods[0] ?? null
  } else {
    wallet = wallets.find((item) => item.walletId === draft.walletId) ?? null
    if (!wallet && !isPlanned) wallet = getUsualWallet(options, wallets)
  }

  const payingWallet = options.wallets.find((item) => item.walletId === method?.wallet?.walletId) ?? null
  const currency =
    method?.wallet?.currencyCode ??
    wallet?.currencyCode ??
    current?.currency ??
    getUsualWallet(options, wallets)?.currencyCode ??
    'USD'
  const amount = parseMoney(draft.text)
  const description = draft.description.trim()

  const paymentDay =
    method?.type !== 'Credit' || isPlanned
      ? null
      : current?.paymentMethod?.paymentMethodId === method.paymentMethodId && current.transactionDate === draft.day
        ? current.maxPaymentDate
        : getPaymentDay(method, draft.day)

  const findProblem = (): ResolvedDraft['problem'] => {
    const missing = (text: string) => ({ text, isUrgent: false })
    if (amount === null || amount <= 0) return missing('Escribe el monto')
    if (!subcategory) return missing('Elige una categoría')
    if (!isPlanned && type === 'Expense' && !method) return missing('Elige con qué pagaste')
    if (!isPlanned && type === 'Income' && !wallet) return missing('Elige en qué cuenta entró')
    if (stage === 'New' && payingWallet && !payingWallet.allowNegative && amount > payingWallet.balance) {
      return { text: `No alcanza: en ${payingWallet.name} hay ${formatMoney(payingWallet.balance)}`, isUrgent: true }
    }
    if (description !== '' && description.length < MIN_NAME) {
      return missing(`La descripción necesita al menos ${MIN_NAME} letras`)
    }
    return null
  }

  return {
    amount,
    currency,
    categories,
    subcategories,
    category,
    subcategory,
    methods,
    wallets,
    method,
    wallet,
    movedWallet: stage === 'New' ? (wallet ?? payingWallet) : null,
    paymentDay,
    problem: findProblem(),
  }
}

/** The request, once there is no problem. */
export function toRequest(draft: Draft, resolved: ResolvedDraft, type: TransactionType, current?: Transaction): NewTransaction {
  const { amount, currency, subcategory, method, wallet } = resolved
  if (amount === null || !subcategory) throw new Error('The draft still has a problem')

  return {
    type,
    subcategoryId: subcategory.subcategoryId,
    paymentMethodId: method?.paymentMethodId ?? null,
    // The API compares a paid expense with what it had, the account it was paid from included.
    walletId: wallet?.walletId ?? (current?.status === 'Paid' ? (current.wallet?.walletId ?? null) : null),
    // Nobody should have to write "Supermercado" after choosing Supermercado.
    description: draft.description.trim() || subcategory.name,
    transactionDate: draft.day,
    currencyCode: currency,
    amount,
    notes: draft.notes.trim() || null,
  }
}
