import type { CameraDto, ListCamerasParams } from '@/lib/api/cameras'
import { UserFacingError } from '@/lib/errors'
import { CAMERAS } from '@/lib/mocks'
import type {
  CreateCameraInput,
  UpdateCameraInput,
} from '@/lib/schemas/camera-schema'

const MOCK_DELAY_MS = 400

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

// generate a new uuid-like id for mock entities
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

// cópia mutável: a exclusão precisa refletir na próxima listagem
let rows: CameraDto[] = CAMERAS.map((c) => ({ ...c })) as CameraDto[]

export async function listCameras(
  params: ListCamerasParams = {},
): Promise<{ data: CameraDto[] }> {
  await delay()
  return {
    data: rows
      .filter(
        (c) =>
          (!params.quadraId || c.quadraId === params.quadraId) &&
          (!params.status || c.status === params.status),
      )
      .map((c) => ({ ...c })),
  }
}

export async function createCamera(
  body: CreateCameraInput,
): Promise<{ data: CameraDto }> {
  await delay()
  // validation: identificador length (mirrors backend .strict())
  if (!body.identificador || body.identificador.trim().length < 1) {
    throw new UserFacingError('Informe o identificador da câmera.')
  }
  if (body.identificador.trim().length < 2) {
    throw new UserFacingError(
      'O identificador precisa ter pelo menos 2 caracteres.',
    )
  }
  if (body.identificador.length > 100) {
    throw new UserFacingError(
      'O identificador pode ter no máximo 100 caracteres.',
    )
  }
  const newCamera: CameraDto = {
    id: generateId(),
    quadraId: body.quadraId,
    identificador: body.identificador.trim(),
    status: body.status ?? 'ativa',
  }
  rows.push(newCamera)
  return { data: { ...newCamera } }
}

export async function updateCamera(
  id: string,
  body: UpdateCameraInput,
): Promise<{ data: CameraDto }> {
  await delay()
  const index = rows.findIndex((c) => c.id === id)
  if (index === -1) {
    throw new UserFacingError('Câmera não encontrada.')
  }
  // validation mirrors backend .strict()
  if (body.identificador !== undefined) {
    if (!body.identificador || body.identificador.trim().length < 1) {
      throw new UserFacingError('Informe o identificador da câmera.')
    }
    if (body.identificador.trim().length < 2) {
      throw new UserFacingError(
        'O identificador precisa ter pelo menos 2 caracteres.',
      )
    }
    if (body.identificador.length > 100) {
      throw new UserFacingError(
        'O identificador pode ter no máximo 100 caracteres.',
      )
    }
  }
  // at least one field required
  if (Object.keys(body).length === 0) {
    throw new UserFacingError('Informe ao menos um campo para atualizar.')
  }
  const updated: CameraDto = {
    ...rows[index],
    ...(body.identificador !== undefined && {
      identificador: body.identificador.trim(),
    }),
    ...(body.status !== undefined && { status: body.status }),
  }
  rows[index] = updated
  return { data: { ...updated } }
}

export async function deleteCamera(id: string): Promise<{ message: string }> {
  await delay()
  if (!rows.some((c) => c.id === id)) {
    throw new UserFacingError('Câmera não encontrada.')
  }
  rows = rows.filter((c) => c.id !== id)
  return { message: 'ok' }
}

// espelha o ON DELETE CASCADE de quadra → camera
export function removeCamerasOfQuadra(quadraId: string) {
  rows = rows.filter((c) => c.quadraId !== quadraId)
}
