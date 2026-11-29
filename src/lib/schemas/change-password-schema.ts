import { z } from 'zod'

import {
  passwordField,
  PASSWORDS_MISMATCH_MESSAGE,
} from '@/lib/schemas/password'

// change-password form (current + new + confirmation). the policy itself lives
// in passwordField, shared with sign-up and reset, so the three stay aligned
// with what the server enforces.
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe sua senha atual'),
    newPassword: passwordField,
    confirmPassword: z
      .string()
      .min(1, 'Digite a nova senha de novo para confirmar'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: PASSWORDS_MISMATCH_MESSAGE,
    path: ['confirmPassword'],
  })
  // the server refuses the previous password too; checking here saves a round
  // trip for an error the user can already see
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'A nova senha precisa ser diferente da atual',
    path: ['newPassword'],
  })

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
