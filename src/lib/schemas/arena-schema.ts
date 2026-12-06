import { z } from 'zod'

import { env } from '@/env'
import type { CreateArenaBody, UpdateArenaBody } from '@/lib/api/arenas'

// limits mirror the backend (arenas.controller.ts), so what passes here never
// comes back as 400
export const ARENA_NAME_MAX = 150
export const ARENA_CITY_MAX = 100
export const ARENA_ADDRESS_MAX = 255
export const ARENA_PHOTO_URL_MAX = 500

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

// the backend takes any string up to 500 chars here (unlike the sponsor
// image), so nothing but this check keeps garbage out of the column. the real
// uploader answers an absolute https url; a path is what a same-origin
// storage would answer. the mock uploader answers a blob: url, accepted only in
// mock mode so it can never be saved against the real api
export function isValidArenaPhotoUrl(value: string): boolean {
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

export const arenaSchema = z.object({
  nome: requiredText({
    empty: 'Informe o nome da arena',
    tooShort: 'O nome precisa ter pelo menos 2 caracteres',
    max: ARENA_NAME_MAX,
    tooLong: `O nome pode ter no máximo ${ARENA_NAME_MAX} caracteres`,
  }),
  cidade: requiredText({
    empty: 'Informe a cidade da arena',
    tooShort: 'A cidade precisa ter pelo menos 2 caracteres',
    max: ARENA_CITY_MAX,
    tooLong: `A cidade pode ter no máximo ${ARENA_CITY_MAX} caracteres`,
  }),
  endereco: requiredText({
    empty: 'Informe o endereço da arena',
    tooShort: 'O endereço precisa ter pelo menos 2 caracteres',
    max: ARENA_ADDRESS_MAX,
    tooLong: `O endereço pode ter no máximo ${ARENA_ADDRESS_MAX} caracteres`,
  }),
  // null = no photo. optional on the backend, so the form never requires one
  fotoUrl: z
    .string()
    .max(
      ARENA_PHOTO_URL_MAX,
      `O endereço da imagem pode ter no máximo ${ARENA_PHOTO_URL_MAX} caracteres`,
    )
    .refine(
      isValidArenaPhotoUrl,
      'Envie a foto de novo: o endereço da imagem não é válido',
    )
    .nullable(),
  // clienteId is required for ADM creating an arena (POST /arenas requires it).
  // CLI does not send it (backend uses their own id). Not used on edit.
  clienteId: z.string().uuid().optional(),
})

export type ArenaInput = z.infer<typeof arenaSchema>

export const EMPTY_ARENA_FORM: ArenaInput = {
  nome: '',
  cidade: '',
  endereco: '',
  fotoUrl: null,
  clienteId: undefined,
}

// create: no photo means the key is left out, not sent as null
// clienteId is only sent when an ADM is creating (CLI uses their own id)
export function toCreateArenaBody(input: ArenaInput): CreateArenaBody {
  return {
    nome: input.nome,
    cidade: input.cidade,
    endereco: input.endereco,
    ...(input.fotoUrl ? { fotoUrl: input.fotoUrl } : {}),
    ...(input.clienteId ? { clienteId: input.clienteId } : {}),
  }
}

// edit: only what changed. the backend tells "omitted" (keeps the column) from
// `fotoUrl: null` (clears it), and its body is .strict() without clienteId, so
// echoing the whole arena back would either overwrite or answer 400
export function toUpdateArenaBody(
  input: ArenaInput,
  initial: ArenaInput,
): UpdateArenaBody {
  const body: UpdateArenaBody = {}
  if (input.nome !== initial.nome) body.nome = input.nome
  if (input.cidade !== initial.cidade) body.cidade = input.cidade
  if (input.endereco !== initial.endereco) body.endereco = input.endereco
  if (input.fotoUrl !== initial.fotoUrl) body.fotoUrl = input.fotoUrl
  return body
}
