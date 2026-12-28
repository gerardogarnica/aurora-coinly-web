import { generatePath } from 'react-router-dom'
import { WALLETS_PATH } from '@/app/layout/nav-items'

export const METHODS_PATH = `${WALLETS_PATH}/metodos`
export const TRANSFER_PATH = `${WALLETS_PATH}/transferir`

export const walletPath = (id: string) => generatePath(`${WALLETS_PATH}/:id`, { id })
/** Opens the transfer with the account it comes out of already chosen. */
export const transferFromPath = (id: string) => `${TRANSFER_PATH}?${new URLSearchParams({ desde: id })}`
