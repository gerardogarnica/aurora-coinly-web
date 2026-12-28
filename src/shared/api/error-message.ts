import { ApiError } from './api-client'

const GENERIC = 'Algo salió mal. Inténtalo de nuevo.'

/** The API answers in English. Each phase adds here the codes its screens can cause. */
const BY_CODE: Record<string, string> = {
  'Auth.InvalidCredentials': 'El correo o la contraseña no son correctos.',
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
