import { z } from 'zod'

import { emailField } from '@/lib/schemas/email'

export const signInSchema = z.object({
  email: emailField('Informe o e-mail que você usou no cadastro'),
  password: z.string().min(1, 'Informe sua senha'),
  rememberMe: z.boolean(),
})

export type SignInInput = z.infer<typeof signInSchema>
