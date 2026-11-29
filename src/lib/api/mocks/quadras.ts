import { removeCamerasOfQuadra } from '@/lib/api/mocks/cameras'
import { unlinkQuadra } from '@/lib/api/mocks/patrocinadores'
import type { ListQuadrasParams, QuadraDto } from '@/lib/api/quadras'
import { UserFacingError } from '@/lib/errors'
import { QUADRAS } from '@/lib/mocks'

const MOCK_DELAY_MS = 400

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

// cópia mutável: a exclusão precisa refletir na próxima listagem
let rows: QuadraDto[] = QUADRAS.map((q) => ({ ...q }))

export async function listQuadras({
  arenaId,
  disponivel,
}: ListQuadrasParams = {}): Promise<{ data: QuadraDto[] }> {
  await delay()
  return {
    data: rows
      .filter(
        (q) =>
          (!arenaId || q.arenaId === arenaId) &&
          (disponivel === undefined || q.disponivel === disponivel),
      )
      .map((q) => ({ ...q })),
  }
}

export async function deleteQuadra(id: string): Promise<{ message: string }> {
  await delay()
  if (!rows.some((q) => q.id === id)) {
    throw new UserFacingError('Quadra não encontrada.')
  }
  rows = rows.filter((q) => q.id !== id)
  removeCamerasOfQuadra(id)
  unlinkQuadra(id)
  return { message: 'ok' }
}
