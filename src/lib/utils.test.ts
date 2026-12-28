import { expect, it } from 'vitest'
import { cn } from './utils'

it('keeps our text sizes next to a color, and still lets the last size win', () => {
  expect(cn('text-nota', 'text-tinta-suave')).toBe('text-nota text-tinta-suave')
  expect(cn('text-lg text-exceso', 'text-cuerpo')).toBe('text-exceso text-cuerpo')
})
