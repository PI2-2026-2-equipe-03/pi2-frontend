import { z } from 'zod'

import type { CameraStatus } from '@/lib/types'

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

export const CAMERA_STATUS_OPTIONS: ReadonlyArray<{
  value: CameraStatus
  label: string
}> = [
  { value: 'ativa', label: 'Ativa' },
  { value: 'inativa', label: 'Inativa' },
  { value: 'manutencao', label: 'Em manutenção' },
]

// POST /cameras body
export const createCameraSchema = z.object({
  quadraId: z.string().min(1, 'Selecione a quadra da câmera'),
  identificador: requiredText({
    empty: 'Informe o identificador da câmera',
    tooShort: 'O identificador precisa ter pelo menos 2 caracteres',
    max: 100,
    tooLong: 'O identificador pode ter no máximo 100 caracteres',
  }),
  status: z.enum(['ativa', 'inativa', 'manutencao']).optional(),
})

export type CreateCameraInput = z.infer<typeof createCameraSchema>

// PATCH /cameras/:id body — only changed fields are sent
export const updateCameraSchema = z.object({
  identificador: requiredText({
    empty: 'Informe o identificador da câmera',
    tooShort: 'O identificador precisa ter pelo menos 2 caracteres',
    max: 100,
    tooLong: 'O identificador pode ter no máximo 100 caracteres',
  }).optional(),
  status: z.enum(['ativa', 'inativa', 'manutencao']).optional(),
})

export type UpdateCameraInput = z.infer<typeof updateCameraSchema>
