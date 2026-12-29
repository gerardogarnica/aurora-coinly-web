import type { PaymentMethod } from '../services/methods.service'

/** Where its money comes from or, on credit, its two days of the month. */
export function describeMethod(method: PaymentMethod): string {
  return method.wallet
    ? `Sale de ${method.wallet.name}`
    : `Crédito, corte el ${method.statementCutoffDay} y pago el ${method.suggestedPaymentDay}`
}
