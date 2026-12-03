import { z } from 'zod'

import type { CreateQuadraBody, UpdateQuadraBody } from '@/lib/api/quadras'

// limits match the backend, so what passes here never comes back as 400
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

// the form uses a single schema for both create and edit; helpers convert
// to the backend-specific bodies
export const quadraSchema = z.object({
  arenaId: z.string().min(1, 'Selecione a arena da quadra'),
  nome: requiredText({
    empty: 'Informe o nome da quadra',
    tooShort: 'O nome precisa ter pelo menos 2 letras',
    max: 100,
    tooLong: 'O nome pode ter no máximo 100 caracteres',
  }),
  // null = no photo. optional on the backend, so the form never requires one
  fotoUrl: z.string().url().nullable(),
  // disponivel is only editable on update; create always defaults to true
  disponivel: z.boolean().optional(),
})

export type QuadraInput = z.infer<typeof quadraSchema>

export const EMPTY_QUADRA_FORM: QuadraInput = {
  arenaId: '',
  nome: '',
  fotoUrl: null,
  disponivel: true,
}

// create: no photo means the key is left out, not sent as null
export function toCreateQuadraBody(input: QuadraInput): CreateQuadraBody {
  return {
    arenaId: input.arenaId,
    nome: input.nome,
    ...(input.fotoUrl ? { fotoUrl: input.fotoUrl } : {}),
  }
}

// edit: only what changed. the backend tells "omitted" (keeps the column) from
// `fotoUrl: null` (clears it)
export function toUpdateQuadraBody(
  input: QuadraInput,
  initial: QuadraInput,
): UpdateQuadraBody {
  const body: UpdateQuadraBody = {}
  if (input.nome !== initial.nome) body.nome = input.nome
  if (input.fotoUrl !== initial.fotoUrl) body.fotoUrl = input.fotoUrl
  if (input.disponivel !== initial.disponivel)
    body.disponivel = input.disponivel
  return body
}
