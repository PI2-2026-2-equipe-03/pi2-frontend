import { z } from 'zod'

import { emailField } from '@/lib/schemas/email'
import {
  confirmPasswordField,
  passwordField,
  PASSWORDS_MISMATCH_MESSAGE,
} from '@/lib/schemas/password'

// schema do formulário de criação de conta (rf/sprint 2 vai integrar com o backend)
export const signUpSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, 'Informe seu nome completo')
      .min(3, 'O nome precisa ter pelo menos 3 letras'),
    email: emailField('Informe seu e-mail: é com ele que você vai entrar'),
    phone: z
      .string()
      .trim()
      .min(1, 'Informe seu celular com DDD')
      .regex(
        /^[0-9()+\-\s]{15}$/,
        'Informe o celular com DDD e 9 dígitos, como (61) 99999-8888',
      ),
    password: passwordField,
    confirmPassword: confirmPasswordField,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: PASSWORDS_MISMATCH_MESSAGE,
    path: ['confirmPassword'],
  })

export type SignUpInput = z.infer<typeof signUpSchema>
