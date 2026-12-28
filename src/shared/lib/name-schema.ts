import { z } from 'zod'

/** The limits the API sets on the name of a category, a subcategory, a wallet, a method and a transaction. */
export const MIN_NAME = 3
export const MAX_NAME = 100

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Escribe un nombre')
  .min(MIN_NAME, `Usa al menos ${MIN_NAME} letras`)
  .max(MAX_NAME, `Usa como máximo ${MAX_NAME} letras`)
