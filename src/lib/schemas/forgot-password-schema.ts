import { z } from 'zod'

import { emailField } from '@/lib/schemas/email'

// schema do formulário de recuperação de senha
export const forgotPasswordSchema = z.object({
  email: emailField('Informe o e-mail da sua conta para receber o link'),
})

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
