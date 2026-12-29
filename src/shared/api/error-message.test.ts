import { describe, expect, it } from 'vitest'
import { ApiError } from './api-client'
import { getErrorMessage } from './error-message'

describe('getErrorMessage', () => {
  it('never shows the English text of the API', () => {
    expect(getErrorMessage(new ApiError(401, 'Invalid.', 'Auth.InvalidCredentials'))).toBe(
      'El correo o la contraseña no son correctos.',
    )
    expect(getErrorMessage(new ApiError(400, 'Some rule.', 'Unknown.Code'), 'No se guardó.')).toBe('No se guardó.')
  })

  it('tells a failing server from a missing connection', () => {
    expect(getErrorMessage(new ApiError(503, ''))).toMatch(/no responde/)
    expect(getErrorMessage(new TypeError('Failed to fetch'))).toMatch(/internet/)
  })
})
