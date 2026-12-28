import { apiFetch, apiPath } from '@/shared/api/api-client'
import type { ApiShape } from '@/shared/api/api-shape'

type MethodWallet = ApiShape<'PaymentMethodWalletSummaryResponse'>

/** `wallet` is null in a credit method; the cutoff and payment days, in one that pays at once. */
export type PaymentMethod = Omit<
  ApiShape<'PaymentMethodSummaryResponse', 'statementCutoffDay' | 'suggestedPaymentDay' | 'notes'>,
  'wallet'
> & { wallet: MethodWallet | null }

const put = (path: string, body?: object) =>
  apiFetch<void>(path, { method: 'PUT', body: body && JSON.stringify(body) })

export const getMethods = () => apiFetch<PaymentMethod[]>('/methods?archived=true')
export const setDefaultMethod = (id: string) => put(apiPath`/methods/${id}/default`)
export const archiveMethod = (id: string) => put(apiPath`/methods/${id}/archive`)
/** `{}`: the method keeps its wallet. */
export const reactivateMethod = (id: string) => put(apiPath`/methods/${id}/reactivate`, {})
