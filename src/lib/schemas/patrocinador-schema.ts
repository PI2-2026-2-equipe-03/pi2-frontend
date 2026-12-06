import { z } from 'zod'

import { env } from '@/env'
import type { CreatePatrocinadorBody, UpdatePatrocinadorBody } from '@/lib/api/patrocinadores'

// limits mirror the backend (sponsors.controller.ts), so what passes here never
// comes back as 400
export const PATROCINADOR_NAME_MAX = 150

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

// same URL validation as arena photo: mock mode accepts blob:, real mode needs
// a valid http/https URL or an absolute path
export function isValidSponsorPhotoUrl(value: string): boolean {
  if (value !== value.trim() || /\s/.test(value)) return false
  if (value.startsWith('/')) return !value.startsWith('//')
  if (env.VITE_USE_MOCKS && value.startsWith('blob:')) return true
  try {
    const { protocol } = new URL(value)
    return protocol === 'https:' || protocol === 'http:'
  } catch {
    return false
  }
}

export const patrocinadorSchema = z.object({
  name: requiredText({
    empty: 'Informe o nome do patrocinador',
    tooShort: 'O nome precisa ter pelo menos 2 caracteres',
    max: PATROCINADOR_NAME_MAX,
    tooLong: `O nome pode ter no máximo ${PATROCINADOR_NAME_MAX} caracteres`,
  }),
  imageUrl: z
    .string()
    .max(
      500,
      `O endereço da imagem pode ter no máximo 500 caracteres`,
    )
    .refine(
      isValidSponsorPhotoUrl,
      'Envie a foto de novo: o endereço da imagem não é válido',
    )
    .nullable()
    .optional(),
  // seconds on screen: backend expects positive integer, reasonable bounds
  duration: z
    .number()
    .int()
    .positive('A duração deve ser positiva')
    .max(120, 'A duração pode ter no máximo 120 segundos'),
  // value in centavos (backend stores NUMERIC): frontend works in reais,
  // converter handles the *100
  value: z
    .number()
    .nonnegative('O valor não pode ser negativo')
    .multipleOf(0.01, 'Use no máximo 2 casas decimais'),
  // courts are optional on create; CLI will only see their own courts
  courtIds: z.array(z.string().uuid()).optional(),
})

export type PatrocinadorInput = z.infer<typeof patrocinadorSchema>

export const EMPTY_PATROCINADOR_FORM: PatrocinadorInput = {
  name: '',
  imageUrl: null,
  duration: 10,
  value: 0,
  courtIds: undefined,
}

// create: omit optional keys that are null/undefined
export function toCreatePatrocinadorBody(
  input: PatrocinadorInput,
): CreatePatrocinadorBody {
  return {
    name: input.name,
    ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
    duration: input.duration,
    value: Math.round(input.value * 100), // reais -> centavos
    ...(input.courtIds?.length ? { courtIds: input.courtIds } : {}),
  }
}

// edit: only what changed. the backend tells "omitted" (keeps the column) from
// `imageUrl: null` (clears it)
export function toUpdatePatrocinadorBody(
  input: PatrocinadorInput,
  initial: PatrocinadorInput,
): UpdatePatrocinadorBody {
  const body: UpdatePatrocinadorBody = {}
  if (input.name !== initial.name) body.name = input.name
  if (input.imageUrl !== initial.imageUrl) body.imageUrl = input.imageUrl
  if (input.duration !== initial.duration) body.duration = input.duration
  if (input.value !== initial.value) body.value = Math.round(input.value * 100)
  if (input.courtIds !== initial.courtIds) body.courtIds = input.courtIds
  return body
}