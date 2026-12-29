import { z } from 'zod'
import { parseMoney } from '@/shared/lib/money'
import { nameSchema } from '@/shared/lib/name-schema'

/** `Wallet.MaxNotesLength` in the API. */
const MAX_NOTES = 1000

const purposeSchema = z.enum(['EmergencyFund', 'OccasionalExpenses', 'SpecificGoal', 'LongTerm', 'General']).nullable()

/** A savings wallet needs a purpose. */
const hasItsPurpose = ({ type, purpose }: { type: string; purpose: string | null }) =>
  type === 'Daily' || purpose !== null
const PURPOSE_ISSUE = { path: ['purpose'], message: 'Elige para qué ahorras' }

const editable = {
  name: nameSchema,
  type: z.enum(['Daily', 'Savings']),
  purpose: purposeSchema,
  allowNegative: z.boolean(),
}

export const newWalletSchema = z
  .object({
    ...editable,
    amount: z.string().refine((text) => parseMoney(text) !== null, 'Escribe cuánto hay, aunque sea 0'),
    currencyCode: z.enum(['USD', 'EUR']),
    openedOn: z.string(),
  })
  .refine(hasItsPurpose, PURPOSE_ISSUE)

export const walletUpdateSchema = z
  .object({ ...editable, notes: z.string().trim().max(MAX_NOTES, `Usa como máximo ${MAX_NOTES} letras`) })
  .refine(hasItsPurpose, PURPOSE_ISSUE)

export type NewWalletForm = z.infer<typeof newWalletSchema>
export type WalletUpdateForm = z.infer<typeof walletUpdateSchema>
