import type { PatrocinadorDto } from '@/lib/api/patrocinadores'
import { UserFacingError } from '@/lib/errors'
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
  courtIds: QUADRA_PATROCINADORES.filter(
    (link) => link.patrocinadorId === p.id,
  ).map((link) => link.quadraId),
}))

export async function listPatrocinadores(): Promise<{
  data: PatrocinadorDto[]
}> {
  await delay()
  return { data: rows.map((p) => ({ ...p, courtIds: [...p.courtIds] })) }
}

export async function deletePatrocinador(
  id: string,
): Promise<{ message: string }> {
  await delay()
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
