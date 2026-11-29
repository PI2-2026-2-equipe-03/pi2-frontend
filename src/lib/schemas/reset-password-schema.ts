import { z } from 'zod'

import {
  confirmPasswordField,
  passwordField,
  PASSWORDS_MISMATCH_MESSAGE,
} from '@/lib/schemas/password'

// schema do formulário de redefinição de senha (nova senha + confirmação)
export const resetPasswordSchema = z
  .object({
    password: passwordField,
    confirmPassword: confirmPasswordField,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: PASSWORDS_MISMATCH_MESSAGE,
    path: ['confirmPassword'],
  })

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
