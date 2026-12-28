import { generatePath } from 'react-router-dom'
import { WALLETS_PATH } from '@/app/layout/nav-items'

export const METHODS_PATH = `${WALLETS_PATH}/metodos`
export const NEW_WALLET_PATH = `${WALLETS_PATH}/nueva`
export const NEW_METHOD_PATH = `${METHODS_PATH}/nuevo`
export const TRANSFER_PATH = `${WALLETS_PATH}/transferir`

export const walletPath = (id: string) => generatePath(`${WALLETS_PATH}/:id`, { id })
/** Opens the transfer with the account it comes out of already chosen. */
export const transferFromPath = (id: string) => `${TRANSFER_PATH}?${new URLSearchParams({ desde: id })}`
/** Opens it with the account the money goes to and how much. */
export const transferToPath = (id: string, amount: number) =>
  `${TRANSFER_PATH}?${new URLSearchParams({ hacia: id, monto: amount.toFixed(2) })}`
export const editWalletPath = (id: string) => `${walletPath(id)}/editar`
export const adjustBalancePath = (id: string) => `${walletPath(id)}/ajustar`
export const editMethodPath = (id: string) => generatePath(`${METHODS_PATH}/:id/editar`, { id })
/** Opens the form with the account it pays from already chosen. */
export const newMethodForPath = (walletId: string) =>
  `${NEW_METHOD_PATH}?${new URLSearchParams({ cuenta: walletId })}`
