import { CREDIT_BOX } from '@/features/wallets/constants/labels'
import { describeMethod } from '@/features/wallets/lib/describe-method'
import type { PaymentMethod } from '@/features/wallets/services/methods.service'
import type { Wallet } from '@/features/wallets/services/wallets.service'
import { formatMoney } from '@/shared/lib/money'

/** A payment method or an account as an option of a form. */
export function methodSource(method: PaymentMethod) {
  const { icon, color } = method.wallet ?? CREDIT_BOX
  return { id: method.paymentMethodId, name: method.name, description: describeMethod(method), icon, color }
}

export function walletSource({ walletId, name, balance, icon, color }: Wallet) {
  return { id: walletId, name, description: `Tiene ${formatMoney(balance)}`, icon, color }
}
