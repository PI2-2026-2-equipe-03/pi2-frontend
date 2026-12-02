import { removeCamerasOfQuadra } from '@/lib/api/mocks/cameras'
import { unlinkQuadra } from '@/lib/api/mocks/patrocinadores'
import type { ListQuadrasParams, QuadraDto } from '@/lib/api/quadras'
import { UserFacingError } from '@/lib/errors'
import { QUADRAS } from '@/lib/mocks'
import type {
  CreateQuadraInput,
  UpdateQuadraInput,
} from '@/lib/schemas/quadra-schema'

const MOCK_DELAY_MS = 400

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

// generate a new uuid-like id for mock entities
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

// cópia mutável: a exclusão precisa refletir na próxima listagem
// adiciona fotoUrl: null às quadras do seed que ainda não têm
let rows: QuadraDto[] = QUADRAS.map((q) => ({
  ...q,
  fotoUrl: (q as QuadraDto & { fotoUrl?: string | null }).fotoUrl ?? null,
}))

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

export async function createQuadra(
  body: CreateQuadraInput,
): Promise<{ data: QuadraDto }> {
  await delay()
  // validation: nome length (mirrors backend .strict())
  if (!body.nome || body.nome.trim().length < 1) {
    throw new UserFacingError('Informe o nome da quadra.')
  }
  if (body.nome.trim().length < 2) {
    throw new UserFacingError('O nome precisa ter pelo menos 2 letras.')
  }
  if (body.nome.length > 100) {
    throw new UserFacingError('O nome pode ter no máximo 100 caracteres.')
  }
  const newQuadra: QuadraDto = {
    id: generateId(),
    arenaId: body.arenaId,
    nome: body.nome.trim(),
    disponivel: true,
    fotoUrl: body.fotoUrl ?? null,
  }
  rows.push(newQuadra)
  return { data: { ...newQuadra } }
}

export async function updateQuadra(
  id: string,
  body: UpdateQuadraInput,
): Promise<{ data: QuadraDto }> {
  await delay()
  const index = rows.findIndex((q) => q.id === id)
  if (index === -1) {
    throw new UserFacingError('Quadra não encontrada.')
  }
  // validation mirrors backend .strict()
  if (body.nome !== undefined) {
    if (!body.nome || body.nome.trim().length < 1) {
      throw new UserFacingError('Informe o nome da quadra.')
    }
    if (body.nome.trim().length < 2) {
      throw new UserFacingError('O nome precisa ter pelo menos 2 letras.')
    }
    if (body.nome.length > 100) {
      throw new UserFacingError('O nome pode ter no máximo 100 caracteres.')
    }
  }
  // at least one field required
  if (Object.keys(body).length === 0) {
    throw new UserFacingError('Informe ao menos um campo para atualizar.')
  }
  const updated: QuadraDto = {
    ...rows[index],
    ...(body.nome !== undefined && { nome: body.nome.trim() }),
    ...(body.disponivel !== undefined && { disponivel: body.disponivel }),
    ...(body.fotoUrl !== undefined && { fotoUrl: body.fotoUrl }),
  }
  rows[index] = updated
  return { data: { ...updated } }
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
