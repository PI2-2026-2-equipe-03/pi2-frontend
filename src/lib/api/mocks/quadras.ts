import { removeCamerasOfQuadra } from '@/lib/api/mocks/cameras'
import { unlinkQuadra } from '@/lib/api/mocks/patrocinadores'
import type {
  CreateQuadraBody,
  ListQuadrasParams,
  QuadraDto,
  UpdateQuadraBody,
} from '@/lib/api/quadras'
import { getMockSession } from '@/lib/auth/session'
import { UserFacingError } from '@/lib/errors'
import { ARENAS, QUADRAS } from '@/lib/mocks'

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

// same id the arenas mock treats as the CLI's own (arena.clienteId)
const MOCK_MANAGER_ID = '101'

// mirrors GET /courts/mine: ADM sees everything, CLI only courts in arenas it
// owns, anyone else gets 403 (shaped like axios, so the screens read it alike)
export async function listMyQuadras(
  params: ListQuadrasParams = {},
): Promise<{ data: QuadraDto[] }> {
  const role = getMockSession()?.role
  if (role !== 'ADM' && role !== 'CLI') {
    await delay()
    const error = new Error('Acesso negado') as Error & {
      isAxiosError: true
      response: {
        status: number
        data: { error: { code: string; message: string } }
      }
    }
    error.isAxiosError = true
    error.response = {
      status: 403,
      data: { error: { code: 'FORBIDDEN', message: 'Acesso negado' } },
    }
    throw error
  }
  const { data } = await listQuadras(params)
  if (role === 'ADM') return { data }
  // arenas created at runtime are not in the seed and belong to this CLI
  const foreign = new Set(
    ARENAS.filter((arena) => arena.clienteId !== MOCK_MANAGER_ID).map(
      (arena) => arena.id,
    ),
  )
  return { data: data.filter((quadra) => !foreign.has(quadra.arenaId)) }
}

export async function createQuadra(
  body: CreateQuadraBody,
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
  body: UpdateQuadraBody,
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
