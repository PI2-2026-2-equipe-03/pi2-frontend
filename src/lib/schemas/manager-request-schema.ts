import { z } from 'zod'

import type { ManagerRequestBody } from '@/lib/api/manager-requests'

function digitsOf(value: string): string {
  return value.replace(/\D/g, '')
}

// required free text: an empty field is told what to type, a too-short one the
// minimum. limits match the backend, so what passes here never comes back as 400
function requiredText(options: {
  empty: string
  tooShort: string
  max: number
  tooLong: string
}) {
  return z
    .string()
    .trim()
    .min(1, options.empty)
    .min(2, options.tooShort)
    .max(options.max, options.tooLong)
}

export const managerRequestSchema = z.object({
  cpf: z
    .string()
    .refine(
      (value) => digitsOf(value).length > 0,
      'Informe o CPF do responsável',
    )
    .refine(
      (value) => digitsOf(value).length === 11,
      'O CPF deve ter 11 dígitos, como 000.000.000-00',
    ),
  cnpj: z
    .string()
    .refine(
      (value) => value === '' || digitsOf(value).length === 14,
      'O CNPJ deve ter 14 dígitos, como 00.000.000/0000-00, ou ficar em branco',
    ),
  companyName: requiredText({
    empty: 'Informe a razão social da empresa',
    tooShort: 'A razão social precisa ter pelo menos 2 letras',
    max: 150,
    tooLong: 'A razão social pode ter no máximo 150 caracteres',
  }),
  courtQuantity: z
    .string()
    .min(1, 'Informe quantas quadras a arena tem')
    .refine(
      (value) =>
        /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 1000,
      'Informe um número inteiro de 1 a 1000',
    ),
  street: requiredText({
    empty: 'Informe a rua da arena',
    tooShort: 'O nome da rua precisa ter pelo menos 2 letras',
    max: 150,
    tooLong: 'O nome da rua pode ter no máximo 150 caracteres',
  }),
  neighborhood: requiredText({
    empty: 'Informe o bairro da arena',
    tooShort: 'O nome do bairro precisa ter pelo menos 2 letras',
    max: 100,
    tooLong: 'O nome do bairro pode ter no máximo 100 caracteres',
  }),
  zipCode: z
    .string()
    .refine((value) => digitsOf(value).length > 0, 'Informe o CEP da arena')
    .refine(
      (value) => digitsOf(value).length === 8,
      'O CEP deve ter 8 dígitos, como 00000-000',
    ),
  city: requiredText({
    empty: 'Informe a cidade da arena',
    tooShort: 'O nome da cidade precisa ter pelo menos 2 letras',
    max: 100,
    tooLong: 'O nome da cidade pode ter no máximo 100 caracteres',
  }),
  state: z
    .string()
    .min(1, 'Informe a sigla do estado, como CE')
    .regex(/^[A-Za-z]{2}$/, 'Use a sigla de 2 letras do estado, como CE'),
})

export type ManagerRequestInput = z.infer<typeof managerRequestSchema>

export function toManagerRequestBody(
  input: ManagerRequestInput,
): ManagerRequestBody {
  return {
    cpf: digitsOf(input.cpf),
    // o backend rejeita cnpj vazio: sem cnpj, o campo não vai no corpo
    ...(input.cnpj ? { cnpj: digitsOf(input.cnpj) } : {}),
    companyName: input.companyName,
    courtQuantity: Number(input.courtQuantity),
    address: {
      street: input.street,
      neighborhood: input.neighborhood,
      zipCode: digitsOf(input.zipCode),
      city: input.city,
      state: input.state.toUpperCase(),
    },
  }
}
