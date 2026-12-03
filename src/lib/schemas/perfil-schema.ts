import { z } from 'zod'

// profile edit form: name only, photo is handled by the upload component.
// min 2, max 150 matches the backend registerBodySchema constraint.
export const perfilSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Informe seu nome')
    .min(2, 'O nome precisa ter pelo menos 2 letras')
    .max(150, 'O nome pode ter no máximo 150 caracteres'),
})

export type PerfilInput = z.infer<typeof perfilSchema>
