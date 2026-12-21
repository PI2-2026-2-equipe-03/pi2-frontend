import type {
  CreatePatrocinadorBody,
  PatrocinadorDto,
  UpdatePatrocinadorBody,
} from '@/lib/api/patrocinadores'
import { UserFacingError } from '@/lib/errors'
import { getMockSession } from '@/lib/auth/session'
import { PATROCINADORES, QUADRA_PATROCINADORES } from '@/lib/mocks'

const MOCK_DELAY_MS = 400

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

// cópia mutável: a exclusão precisa refletir na próxima listagem
let rows: PatrocinadorDto[] = PATROCINADORES.map((p) => ({
  id: p.id,
  name: p.nome,
  imageUrl: p.fotoUrl,
  duration: p.duracao,
  value: p.valor,
  scale: 1,
  courtIds: QUADRA_PATROCINADORES.filter(
    (link) => link.patrocinadorId === p.id,
  ).map((link) => link.quadraId),
}))

let nextId = 5

// mirrors B7-07: /sponsors is gestor-only, so an ADM owns (and sees) none
const isGestor = () => getMockSession()?.role === 'CLI'

function assertGestor() {
  if (!isGestor()) {
    throw new UserFacingError(
      'Seu perfil não tem permissão para acessar este recurso',
    )
  }
}

export async function listPatrocinadores(): Promise<{
  data: PatrocinadorDto[]
}> {
  await delay()
  if (!isGestor()) return { data: [] }
  return { data: rows.map((p) => ({ ...p, courtIds: [...p.courtIds] })) }
}

export async function createPatrocinador(
  body: CreatePatrocinadorBody,
): Promise<{
  data: PatrocinadorDto
}> {
  await delay()
  assertGestor()
  const newPatrocinador: PatrocinadorDto = {
    id: String(nextId++),
    name: body.name,
    imageUrl: body.imageUrl ?? null,
    duration: body.duration,
    value: body.value,
    scale: body.scale ?? 1,
    courtIds: body.courtIds ?? [],
  }
  rows = [...rows, newPatrocinador]
  return { data: newPatrocinador }
}

export async function updatePatrocinador(
  id: string,
  body: UpdatePatrocinadorBody,
): Promise<{ data: PatrocinadorDto }> {
  await delay()
  assertGestor()
  const index = rows.findIndex((p) => p.id === id)
  if (index === -1) {
    throw new UserFacingError('Patrocinador não encontrado.')
  }
  const updated: PatrocinadorDto = {
    ...rows[index],
    ...(body.name !== undefined && { name: body.name }),
    ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl }),
    ...(body.duration !== undefined && { duration: body.duration }),
    ...(body.value !== undefined && { value: body.value }),
    ...(body.scale !== undefined && { scale: body.scale }),
    ...(body.courtIds !== undefined && { courtIds: body.courtIds }),
  }
  rows = rows.map((p, i) => (i === index ? updated : p))
  return { data: updated }
}

export async function deletePatrocinador(
  id: string,
): Promise<{ message: string }> {
  await delay()
  assertGestor()
  if (!rows.some((p) => p.id === id)) {
    throw new UserFacingError('Patrocinador não encontrado.')
  }
  rows = rows.filter((p) => p.id !== id)
  return { message: 'ok' }
}

// espelha o ON DELETE CASCADE de quadra → quadra_patrocinador
export function unlinkQuadra(quadraId: string) {
  rows = rows.map((p) => ({
    ...p,
    courtIds: p.courtIds.filter((id) => id !== quadraId),
  }))
}
