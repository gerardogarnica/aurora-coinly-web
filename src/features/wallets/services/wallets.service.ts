import { apiFetch, apiPath } from '@/shared/api/api-client'
import type { ApiSchemas, ApiShape } from '@/shared/api/api-shape'
import { monthRange } from '@/shared/lib/dates'

export type WalletType = ApiSchemas['WalletType']
export type SavingsPurpose = ApiSchemas['SavingsPurpose']
export type Wallet = ApiShape<'WalletSummaryResponse', 'purpose' | 'notes'>
export type Transfer = ApiShape<'TransferBetweenWalletsRequest'>

export type NewWallet = ApiShape<'CreateWalletRequest', 'purpose' | 'notes'>
export type WalletUpdate = ApiShape<'UpdateWalletRequest', 'purpose' | 'notes'>
export type BalanceAdjustment = ApiShape<'AdjustWalletBalanceRequest', 'notes'>

type Counterpart = ApiShape<'WalletOperationCounterpartResponse'>
export type WalletOperation = Omit<ApiShape<'WalletOperationResponse', 'transactionId'>, 'counterpartWallet'> & {
  counterpartWallet: Counterpart | null
}

const put = (path: string, body?: object) =>
  apiFetch<void>(path, { method: 'PUT', body: body && JSON.stringify(body) })

export const getWallets = () => apiFetch<Wallet[]>('/wallets?archived=true')

/** The operations of a month (`2026-12`), the oldest first. */
export function getWalletHistory(id: string, month: string): Promise<WalletOperation[]> {
  const { from, to } = monthRange(month)
  return apiFetch(`${apiPath`/wallets/${id}/history`}?${new URLSearchParams({ dateFrom: from, dateTo: to })}`)
}

export const transferBetweenWallets = (transfer: Transfer) =>
  apiFetch<void>('/wallets/transfer', { method: 'POST', body: JSON.stringify(transfer) })

/** Resolves to the id of the new wallet. */
export const createWallet = (wallet: NewWallet) =>
  apiFetch<string>('/wallets', { method: 'POST', body: JSON.stringify(wallet) })
export const updateWallet = (id: string, wallet: WalletUpdate) => put(apiPath`/wallets/${id}`, wallet)
export const adjustBalance = (id: string, adjustment: BalanceAdjustment) =>
  put(apiPath`/wallets/${id}/balance`, adjustment)
export const archiveWallet = (id: string) => put(apiPath`/wallets/${id}/archive`)
export const reactivateWallet = (id: string) => put(apiPath`/wallets/${id}/reactivate`)
