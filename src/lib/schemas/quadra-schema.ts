import { z } from 'zod'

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

// POST /courts body
export const createQuadraSchema = z.object({
  arenaId: z.string().min(1, 'Selecione a arena da quadra'),
  nome: requiredText({
    empty: 'Informe o nome da quadra',
    tooShort: 'O nome precisa ter pelo menos 2 letras',
    max: 100,
    tooLong: 'O nome pode ter no máximo 100 caracteres',
  }),
  fotoUrl: z.string().url().nullable().optional(),
})

export type CreateQuadraInput = z.infer<typeof createQuadraSchema>

// PATCH /courts/:id body — only changed fields are sent
export const updateQuadraSchema = z.object({
  nome: requiredText({
    empty: 'Informe o nome da quadra',
    tooShort: 'O nome precisa ter pelo menos 2 letras',
    max: 100,
    tooLong: 'O nome pode ter no máximo 100 caracteres',
  }).optional(),
  disponivel: z.boolean().optional(),
  fotoUrl: z.string().url().nullable().optional(),
})

export type UpdateQuadraInput = z.infer<typeof updateQuadraSchema>
