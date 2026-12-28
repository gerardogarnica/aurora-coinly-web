import { apiFetch, apiPath } from '@/shared/api/api-client'
import type { ApiSchemas, ApiShape } from '@/shared/api/api-shape'
import { monthRange } from '@/shared/lib/dates'

export type WalletType = ApiSchemas['WalletType']
export type SavingsPurpose = ApiSchemas['SavingsPurpose']
export type Wallet = ApiShape<'WalletSummaryResponse', 'purpose' | 'notes'>
export type Transfer = ApiShape<'TransferBetweenWalletsRequest'>

type Counterpart = ApiShape<'WalletOperationCounterpartResponse'>
export type WalletOperation = Omit<ApiShape<'WalletOperationResponse', 'transactionId'>, 'counterpartWallet'> & {
  counterpartWallet: Counterpart | null
}

export const getWallets = () => apiFetch<Wallet[]>('/wallets?archived=true')

/** The operations of a month (`2026-12`), the oldest first. */
export function getWalletHistory(id: string, month: string): Promise<WalletOperation[]> {
  const { from, to } = monthRange(month)
  return apiFetch(`${apiPath`/wallets/${id}/history`}?${new URLSearchParams({ dateFrom: from, dateTo: to })}`)
}

export const transferBetweenWallets = (transfer: Transfer) =>
  apiFetch<void>('/wallets/transfer', { method: 'POST', body: JSON.stringify(transfer) })
