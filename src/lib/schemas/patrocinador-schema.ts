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
// o backend aceita qualquer escala > 0; o piso fixo de 25% é o mesmo do
// editor de enquadramento e evita logo ilegível
export const SPONSOR_MIN_SCALE = 0.25
export const SPONSOR_MAX_SCALE = 1
export const SPONSOR_SCALE_STEP = 0.05
// valor inicial do cadastro; o backend assume 1 quando o campo é omitido
export const SPONSOR_DEFAULT_SCALE = 0.6

// a fração trafega com até 2 casas: evita 0.35000000000000003 do slider
export function roundScale(value: number): number {
  return Math.round(value * 100) / 100
}

const scaleSchema = z
  .number()
  .min(SPONSOR_MIN_SCALE, `A escala mínima é ${SPONSOR_MIN_SCALE * 100}%`)
  .max(SPONSOR_MAX_SCALE, `A escala máxima é ${SPONSOR_MAX_SCALE * 100}%`)
  .multipleOf(0.01, 'Use no máximo 2 casas decimais')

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

// the field is a plain text input, so the browser never decides what a comma
// means: "1500,50" and "1500.50" both land as 1500.5, and a blank or non-numeric
// entry stays NaN/undefined instead of coercing to 0
export function parseMoneyInput(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw
  const text = raw.trim().replace(/^R\$\s*/, '')
  if (text === '') return undefined
  // a comma is the decimal mark, so any dot before it is a thousands separator.
  // without a comma, dots in groups of exactly three digits ("1.500",
  // "1.500.000") are thousands too: read as decimals they would carry 3 places,
  // which the field never accepts, so the pt-BR reading takes nothing away
  const normalized = text.includes(',')
    ? text.replace(/\./g, '').replace(',', '.')
    : /^\d{1,3}(\.\d{3})+$/.test(text)
      ? text.replace(/\./g, '')
      : text
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : Number.NaN
}

// text shown in the field: always 2 decimals with a comma, so cents survive
export function formatMoneyInput(value: number): string {
  return value.toFixed(2).replace('.', ',')
}

const requiredValue = {
  error: (issue: { input?: unknown }) =>
    issue.input === undefined ? 'Informe o valor' : 'Informe um valor válido',
}

const valueNumber = z
  .number(requiredValue)
  .nonnegative('O valor não pode ser negativo')
  .multipleOf(0.01, 'Use no máximo 2 casas decimais')
  .max(
    PATROCINADOR_VALUE_MAX,
    `O valor pode ter no máximo ${PATROCINADOR_VALUE_MAX}`,
  )

const valueSchema = z.preprocess(parseMoneyInput, valueNumber)

// edit is a partial PATCH: an omitted key keeps the column, but a blank field
// is a mistake, not "keep" (so it is NaN here, not undefined)
const optionalValueSchema = z
  .preprocess(
    (raw) =>
      raw === undefined ? undefined : (parseMoneyInput(raw) ?? Number.NaN),
    valueNumber,
  )
  .optional()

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
  scale: scaleSchema,
  value: valueSchema,
  courtIds: z
    .array(z.guid())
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
  scale: scaleSchema.optional(),
  value: optionalValueSchema,
  courtIds: z
    .array(z.guid())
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
  scale: SPONSOR_DEFAULT_SCALE,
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
    scale: input.scale,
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
  if (input.scale !== undefined && input.scale !== initial.scale)
    body.scale = input.scale
  if (input.value !== undefined && input.value !== initial.value)
    body.value = input.value
  if (input.courtIds !== undefined && input.courtIds !== initial.courtIds)
    body.courtIds = input.courtIds
  return body
}
