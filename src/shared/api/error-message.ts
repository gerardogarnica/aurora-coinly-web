import { ApiError } from './api-client'

const GENERIC = 'Algo salió mal. Inténtalo de nuevo.'

/** The API answers in English. Each phase adds here the codes its screens can cause. */
const BY_CODE: Record<string, string> = {
  'Auth.InvalidCredentials': 'El correo o la contraseña no son correctos.',

  'Category.NameAlreadyExists': 'Ya tienes una categoría con ese nombre.',
  'Category.SubcategoryNameAlreadyExists': 'Esa categoría ya tiene una subcategoría con ese nombre.',
  'Category.NotFound': 'Esa categoría ya no existe.',
  'Category.SubcategoryNotFound': 'Esa subcategoría ya no existe.',
  'Category.IsArchived': 'La categoría está archivada. Reactívala para cambiarla.',
  'Category.SubcategoryIsArchived': 'La subcategoría está archivada. Reactívala para cambiarla.',
  'Category.CatalogRequiresNoCategories': 'Ya tienes categorías, así que el catálogo no se puede cargar.',

  'Wallet.NotFound': 'Esa cuenta ya no existe.',
  'Wallet.InsufficientFunds': 'No hay saldo suficiente en la cuenta de la que sale.',
  'Wallet.CurrenciesNotMatch': 'Las dos cuentas deben tener la misma moneda.',
  'Wallet.IsArchived': 'La cuenta está archivada. Reactívala para usarla.',
  'Wallet.BalanceUnchanged': 'La cuenta ya tiene ese saldo.',
  'Wallet.NegativeBalanceNotAllowed': 'Esta cuenta no puede quedar en negativo.',
  'Wallet.BalanceNotZero': 'Para archivar la cuenta, su saldo debe estar en 0.',
  'Wallet.HasActivePaymentMethods': 'Aún hay métodos de pago que usan esta cuenta.',
  'Wallet.SavingsCannotPay': 'Una cuenta de ahorro no puede pagar gastos.',
  'Transaction.NotFound': 'Ese movimiento ya no existe.',
  'Transaction.NotPending': 'Ese gasto ya no está por pagar.',
  'Transaction.NotPlanned': 'Ese movimiento ya no está planificado.',
  'Transaction.NotPaid': 'Ese gasto ya no está pagado.',
  'Transaction.IsVoided': 'Ese movimiento está anulado.',
  'Transaction.InvalidPaymentDate': 'La fecha del pago no puede ser anterior a la de la compra.',
  'Transaction.DateInFuture': 'La fecha no puede ser posterior a hoy.',
  'Transaction.ExpectedDateInPast': 'La fecha prevista no puede ser anterior a hoy.',
  'Transaction.PaidDataNotEditable': 'Ya está pagado: su monto, su fecha y su cuenta no se pueden cambiar.',
  'PaymentMethod.NotFound': 'Ese método de pago ya no existe.',
  'PaymentMethod.IsArchived': 'El método de pago está archivado. Reactívalo para usarlo.',
}

const BY_STATUS: Record<number, string> = {
  403: 'No tienes permiso para hacer esto.',
  404: 'No lo encontramos. Puede que ya no exista.',
  409: 'Ya existe uno igual.',
}

/**
 * The one way to turn a caught error into text for a person. Never show `error.message`: it is
 * English from the API, or noise such as "Failed to fetch".
 */
export function getErrorMessage(error: unknown, fallback: string = GENERIC): string {
  if (error instanceof ApiError) {
    if (error.status >= 500) return 'Coinly no responde bien ahora mismo. Inténtalo en unos minutos.'
    return (error.code && BY_CODE[error.code]) || BY_STATUS[error.status] || fallback
  }
  // `fetch` rejects with a TypeError when the request never got an answer.
  if (error instanceof TypeError) return 'No pudimos conectar con Coinly. Revisa tu internet e inténtalo de nuevo.'
  return fallback
}
