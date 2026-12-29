import { z } from 'zod'
import { nameSchema } from '@/shared/lib/name-schema'

export const methodSchema = z
  .object({
    name: nameSchema,
    type: z.enum(['Immediate', 'Credit']),
    walletId: z.string().nullable(),
    cutoffDay: z.number(),
    paymentDay: z.number(),
    isDefault: z.boolean(),
  })
  .refine((values) => values.type === 'Credit' || values.walletId !== null, {
    path: ['walletId'],
    message: 'Elige de qué cuenta sale',
  })

export type MethodForm = z.infer<typeof methodSchema>
