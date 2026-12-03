import type {
  ArenaAgentTokenDto,
  ArenaDto,
  CreateArenaBody,
  IssuedAgentTokenDto,
  ListArenaAgentTokensResponse,
  ListArenasParams,
  ListArenasResponse,
  RevokedAgentTokenDto,
  UpdateArenaBody,
} from '@/lib/api/arenas'
import { listQuadras } from '@/lib/api/mocks/quadras'
import { paginateInMemory } from '@/lib/api/pagination'
import { getMockSession } from '@/lib/auth/session'
import { UserFacingError } from '@/lib/errors'
import { ARENAS } from '@/lib/mocks'

const MOCK_DELAY_MS = 400

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

// mutable copy: create, edit and delete have to show up in the next listing
let rows: ArenaDto[] = ARENAS.map((arena) => ({ ...arena }))

// the id a CLI session owns in the seed (arena.clienteId is the domain id)
const MOCK_MANAGER_ID = '101'

// shaped like what axios produces, so getApiErrorMessage and the status checks
// in the screens read a mock failure exactly like a real one
function mockHttpError(status: number, code: string, message: string) {
  const error = new Error(message) as Error & {
    isAxiosError: true
    response: {
      status: number
      data: { error: { code: string; message: string } }
    }
  }
  error.isAxiosError = true
  error.response = { status, data: { error: { code, message } } }
  return error
}

function matching({ cidade, q }: Pick<ListArenasParams, 'cidade' | 'q'>) {
  const cityTerm = cidade ? normalize(cidade.trim()) : ''
  const nameTerm = q ? normalize(q.trim()) : ''
  return rows.filter(
    (arena) =>
      (!cityTerm || normalize(arena.cidade).includes(cityTerm)) &&
      (!nameTerm || normalize(arena.nome).includes(nameTerm)),
  )
}

// same semantics as the route: ILIKE contains, `q` only looks at the name.
// seed order is kept (the route sorts by name): the client screens read this
// mock too, and both lists below share the order, which is all the join needs
export async function listArenas({
  page,
  limit,
  cidade,
  q,
}: ListArenasParams): Promise<ListArenasResponse> {
  await delay()
  const found = matching({ cidade, q }).map((arena) => ({ ...arena }))
  return paginateInMemory(found, { page, limit })
}

// mirrors GET /arenas/mine: ADM sees everything, CLI only the arenas it owns,
// anyone else is a 403. lets the screen be proven scoped without a backend
export async function listMyArenas({
  page,
  limit,
  cidade,
  q,
}: ListArenasParams): Promise<ListArenasResponse> {
  await delay()
  const role = getMockSession()?.role
  if (role !== 'ADM' && role !== 'CLI') {
    throw mockHttpError(403, 'FORBIDDEN', 'Acesso negado')
  }
  const found = matching({ cidade, q })
    .filter((arena) => role === 'ADM' || arena.clienteId === MOCK_MANAGER_ID)
    .map((arena) => ({ ...arena }))
  return paginateInMemory(found, { page, limit })
}

// mirrors POST /arenas: a CLI owns what it creates; an ADM has to name the
// manager, and the screen has no way to (pi2-backend#81), so this is the 400
export async function createArena(
  body: CreateArenaBody,
): Promise<{ data: ArenaDto }> {
  await delay()
  const role = getMockSession()?.role
  if (role === 'ADM') {
    throw mockHttpError(
      400,
      'VALIDATION_ERROR',
      'clienteId: obrigatório para administradores',
    )
  }
  const arena: ArenaDto = {
    id: crypto.randomUUID(),
    codigo: `ARENA-${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
    clienteId: MOCK_MANAGER_ID,
    nome: body.nome,
    cidade: body.cidade,
    endereco: body.endereco,
    fotoUrl: body.fotoUrl ?? null,
  }
  rows = [...rows, arena]
  console.debug('[mock] POST /arenas', body)
  return { data: { ...arena } }
}

const UPDATABLE_KEYS = ['nome', 'cidade', 'endereco', 'fotoUrl'] as const

// mirrors the `campo in body` loop: a present key writes (null clears the
// photo), an absent one keeps the column. an empty body and an unknown key
// are the two 400s the real route gives
export async function updateArena(
  id: string,
  body: UpdateArenaBody,
): Promise<{ data: ArenaDto }> {
  await delay()
  console.debug('[mock] PATCH /arenas/' + id, body)
  const unknown = Object.keys(body).find(
    (key) => !(UPDATABLE_KEYS as readonly string[]).includes(key),
  )
  if (unknown) {
    throw mockHttpError(
      400,
      'VALIDATION_ERROR',
      `Dados: Unrecognized key: "${unknown}"`,
    )
  }
  if (Object.keys(body).length === 0) {
    throw mockHttpError(
      400,
      'VALIDATION_ERROR',
      'Dados: Informe ao menos um campo',
    )
  }
  const current = rows.find((arena) => arena.id === id)
  if (!current) {
    throw mockHttpError(404, 'NOT_FOUND', 'Arena não encontrada')
  }
  const updated: ArenaDto = { ...current }
  for (const key of UPDATABLE_KEYS) {
    if (key in body) Object.assign(updated, { [key]: body[key] })
  }
  rows = rows.map((arena) => (arena.id === id ? updated : arena))
  return { data: { ...updated } }
}

// mirrors DELETE /arenas/:id: an arena with courts is a 409, not a cascade
export async function deleteArena(id: string): Promise<{ message: string }> {
  await delay()
  if (!rows.some((arena) => arena.id === id)) {
    throw mockHttpError(404, 'NOT_FOUND', 'Arena não encontrada')
  }
  const { data: courts } = await listQuadras({ arenaId: id })
  if (courts.length > 0) {
    throw mockHttpError(
      409,
      'CONFLICT',
      'Arena possui quadras. Exclua as quadras antes de excluir a arena',
    )
  }
  rows = rows.filter((arena) => arena.id !== id)
  agents = new Map(agents)
  agents.delete(id)
  return { message: 'Arena excluída com sucesso' }
}

const ALL_ARENAS_PAGE_SIZE = 100
const ALL_ARENAS_MAX_PAGES = 5

export async function listAllArenas(): Promise<ArenaDto[]> {
  await delay()
  // return all arenas without pagination (mirrors the real function)
  const all: ArenaDto[] = []
  for (let page = 1; page <= ALL_ARENAS_MAX_PAGES; page++) {
    const response = await listArenas({ page, limit: ALL_ARENAS_PAGE_SIZE })
    all.push(...response.data)
    if (response.pagination.currentPage >= response.pagination.totalPages) {
      return all
    }
  }
  console.warn(
    `listAllArenas stopped at ${ALL_ARENAS_MAX_PAGES} pages; the list is truncated`,
  )
  return all
}

type MockAgent = NonNullable<ArenaAgentTokenDto['agent']>

// in-memory agent per arena, so generating and revoking survive a refetch.
// arena 1 has an agent that already reported in, arena 2 one that never did
let agents = new Map<string, MockAgent>([
  [
    '1',
    {
      id: 'agent-1',
      createdAt: '2026-11-20T13:00:00.000Z',
      lastContactAt: '2026-12-01T12:30:00.000Z',
    },
  ],
  [
    '2',
    {
      id: 'agent-2',
      createdAt: '2026-11-28T09:15:00.000Z',
      lastContactAt: null,
    },
  ],
])

let agentCounter = 100

function findArena(arenaId: string) {
  const arena = rows.find((item) => item.id === arenaId)
  if (!arena) throw new UserFacingError('Arena não encontrada.')
  return arena
}

// same filters as GET /arenas: `q` on the name, `cidade` on the city
export async function listArenaAgentTokens({
  page,
  limit,
  cidade,
  q,
}: ListArenasParams): Promise<ListArenaAgentTokensResponse> {
  await delay()
  const withStatus: ArenaAgentTokenDto[] = matching({ cidade, q }).map(
    (arena) => ({
      id: arena.id,
      codigo: arena.codigo,
      nome: arena.nome,
      cidade: arena.cidade,
      agent: agents.get(arena.id) ?? null,
    }),
  )
  return paginateInMemory(withStatus, { page, limit })
}

export async function issueAgentToken(
  arenaId: string,
): Promise<IssuedAgentTokenDto> {
  await delay()
  const arena = findArena(arenaId)
  const revokedAgents = agents.has(arenaId) ? 1 : 0
  const agentId = `agent-${++agentCounter}`
  agents = new Map(agents).set(arenaId, {
    id: agentId,
    createdAt: new Date().toISOString(),
    lastContactAt: null,
  })
  return {
    agentId,
    arenaId,
    arenaCode: arena.codigo,
    token: `mock-agent-token-${agentCounter}-${crypto.randomUUID()}`,
    revokedAgents,
  }
}

// idempotent like the route: no active agent means revokedAgents 0
export async function revokeAgentToken(
  arenaId: string,
): Promise<RevokedAgentTokenDto> {
  await delay()
  const arena = findArena(arenaId)
  const revokedAgents = agents.has(arenaId) ? 1 : 0
  agents = new Map(agents)
  agents.delete(arenaId)
  return { arenaId, arenaCode: arena.codigo, revokedAgents }
}
