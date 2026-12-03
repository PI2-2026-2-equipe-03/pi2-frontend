import { z } from 'zod'

import type { CreateCameraBody, UpdateCameraBody } from '@/lib/api/cameras'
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

// the form uses a single schema for both create and edit; helpers convert
// to the backend-specific bodies
export const cameraSchema = z.object({
  quadraId: z.string().min(1, 'Selecione a quadra da câmera'),
  identificador: requiredText({
    empty: 'Informe o identificador da câmera',
    tooShort: 'O identificador precisa ter pelo menos 2 caracteres',
    max: 100,
    tooLong: 'O identificador pode ter no máximo 100 caracteres',
  }),
  // required in the form (defaultValues supplies 'ativa'): a .default() here
  // would make the resolver's input/output types diverge and break useForm
  status: z.enum(['ativa', 'inativa', 'manutencao']),
})

export type CameraInput = z.infer<typeof cameraSchema>

export const EMPTY_CAMERA_FORM: CameraInput = {
  quadraId: '',
  identificador: '',
  status: 'ativa',
}

// create: status defaults to 'ativa' if not provided
export function toCreateCameraBody(input: CameraInput): CreateCameraBody {
  return {
    quadraId: input.quadraId,
    identificador: input.identificador,
    status: input.status,
  }
}

// edit: only what changed
export function toUpdateCameraBody(
  input: CameraInput,
  initial: CameraInput,
): UpdateCameraBody {
  const body: UpdateCameraBody = {}
  if (input.identificador !== initial.identificador)
    body.identificador = input.identificador
  if (input.status !== initial.status) body.status = input.status
  return body
}
