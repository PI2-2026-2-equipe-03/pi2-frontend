import { z } from 'zod'

import { env } from '@/env'
import type {
  CreatePatrocinadorBody,
  UpdatePatrocinadorBody,
} from '@/lib/api/patrocinadores'

// limits mirror the backend (sponsors controller), so what passes here never
// comes back as 400
export const PATROCINADOR_NAME_MAX = 150
export const PATROCINADOR_DURATION_MAX = 30
export const PATROCINADOR_COURTS_MAX = 100
export const PATROCINADOR_VALUE_MAX = 99999999.99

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

// backend accepts: ^/uploads/[A-Za-z0-9/_.-]+$  OR  https? URL
// mock mode also accepts blob: for the ImageUpload preview, but blob: must not
// be sent to the real API
export function isValidSponsorPhotoUrl(value: string): boolean {
  if (value !== value.trim() || /\s/.test(value)) return false
  if (value.startsWith('/')) {
    return /^\/uploads\/[A-Za-z0-9/_.-]+$/.test(value)
  }
  if (env.VITE_USE_MOCKS && value.startsWith('blob:')) return true
  try {
    const { protocol } = new URL(value)
    return protocol === 'https:' || protocol === 'http:'
  } catch {
    return false
  }
}

// CREATE schema (POST): imageUrl and courtIds are required by the backend
export const patrocinadorCreateSchema = z.object({
  name: requiredText({
    empty: 'Informe o nome do patrocinador',
    tooShort: 'O nome precisa ter pelo menos 2 caracteres',
    max: PATROCINADOR_NAME_MAX,
    tooLong: `O nome pode ter no máximo ${PATROCINADOR_NAME_MAX} caracteres`,
  }),
  imageUrl: z
    .string()
    .max(500, `O endereço da imagem pode ter no máximo 500 caracteres`)
    .refine(
      isValidSponsorPhotoUrl,
      'Envie a foto de novo: o endereço da imagem não é válido',
    ),
  duration: z.coerce
    .number()
    .int()
    .positive('A duração deve ser positiva')
    .max(
      PATROCINADOR_DURATION_MAX,
      `A duração pode ter no máximo ${PATROCINADOR_DURATION_MAX} segundos`,
    ),
  value: z.coerce
    .number()
    .nonnegative('O valor não pode ser negativo')
    .multipleOf(0.01, 'Use no máximo 2 casas decimais')
    .max(
      PATROCINADOR_VALUE_MAX,
      `O valor pode ter no máximo ${PATROCINADOR_VALUE_MAX}`,
    ),
  courtIds: z
    .array(z.string().uuid())
    .min(1, 'Selecione ao menos uma quadra')
    .max(
      PATROCINADOR_COURTS_MAX,
      `No máximo ${PATROCINADOR_COURTS_MAX} quadras`,
    )
    .refine((arr) => new Set(arr).size === arr.length, 'Não repita quadras'),
})

// EDIT schema (PATCH): all fields optional, backend accepts partial
export const patrocinadorEditSchema = z.object({
  name: requiredText({
    empty: 'Informe o nome do patrocinador',
    tooShort: 'O nome precisa ter pelo menos 2 caracteres',
    max: PATROCINADOR_NAME_MAX,
    tooLong: `O nome pode ter no máximo ${PATROCINADOR_NAME_MAX} caracteres`,
  }).optional(),
  imageUrl: z
    .string()
    .max(500, `O endereço da imagem pode ter no máximo 500 caracteres`)
    .refine(
      isValidSponsorPhotoUrl,
      'Envie a foto de novo: o endereço da imagem não é válido',
    )
    .nullable()
    .optional(),
  duration: z.coerce
    .number()
    .int()
    .positive('A duração deve ser positiva')
    .max(
      PATROCINADOR_DURATION_MAX,
      `A duração pode ter no máximo ${PATROCINADOR_DURATION_MAX} segundos`,
    )
    .optional(),
  value: z.coerce
    .number()
    .nonnegative('O valor não pode ser negativo')
    .multipleOf(0.01, 'Use no máximo 2 casas decimais')
    .max(
      PATROCINADOR_VALUE_MAX,
      `O valor pode ter no máximo ${PATROCINADOR_VALUE_MAX}`,
    )
    .optional(),
  courtIds: z
    .array(z.string().uuid())
    .max(
      PATROCINADOR_COURTS_MAX,
      `No máximo ${PATROCINADOR_COURTS_MAX} quadras`,
    )
    .refine((arr) => new Set(arr).size === arr.length, 'Não repita quadras')
    .optional(),
})

export type PatrocinadorCreateInput = z.infer<typeof patrocinadorCreateSchema>
export type PatrocinadorEditInput = z.infer<typeof patrocinadorEditSchema>

// form uses create schema when registering, edit schema when editing
// empty form values for create
export const EMPTY_PATROCINADOR_FORM: PatrocinadorCreateInput = {
  name: '',
  imageUrl: '',
  duration: 10,
  value: 0,
  courtIds: [],
}

// create: send reais (not centavos), imageUrl required, courtIds required
export function toCreatePatrocinadorBody(
  input: PatrocinadorCreateInput,
): CreatePatrocinadorBody {
  return {
    name: input.name,
    imageUrl: input.imageUrl,
    duration: input.duration,
    value: input.value, // reais, 2 decimal places
    courtIds: input.courtIds,
  }
}

// edit: only what changed. backend tells "omitted" (keeps column) from
// `imageUrl: null` (clears it)
export function toUpdatePatrocinadorBody(
  input: PatrocinadorEditInput,
  initial: PatrocinadorCreateInput,
): UpdatePatrocinadorBody {
  const body: UpdatePatrocinadorBody = {}
  if (input.name !== undefined && input.name !== initial.name)
    body.name = input.name
  if (input.imageUrl !== undefined && input.imageUrl !== initial.imageUrl)
    body.imageUrl = input.imageUrl
  if (input.duration !== undefined && input.duration !== initial.duration)
    body.duration = input.duration
  if (input.value !== undefined && input.value !== initial.value)
    body.value = input.value
  if (input.courtIds !== undefined && input.courtIds !== initial.courtIds)
    body.courtIds = input.courtIds
  return body
}
