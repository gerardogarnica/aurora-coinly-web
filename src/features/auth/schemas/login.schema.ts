import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Escribe tu correo').pipe(z.email('Revisa el correo: le falta algo')),
  password: z.string().min(1, 'Escribe tu contraseña'),
})

export type LoginForm = z.infer<typeof loginSchema>
