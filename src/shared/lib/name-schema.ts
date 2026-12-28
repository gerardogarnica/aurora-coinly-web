import { z } from 'zod'

/** The limit the API sets on the name of a category, a subcategory, a wallet and a method. */
const MAX_NAME = 100

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Escribe un nombre')
  .max(MAX_NAME, `Usa como máximo ${MAX_NAME} letras`)
