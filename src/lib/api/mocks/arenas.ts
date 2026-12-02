import type {
  ArenaAgentTokenDto,
  ArenaDto,
  IssuedAgentTokenDto,
  ListArenaAgentTokensResponse,
  ListArenasParams,
  ListArenasResponse,
  RevokedAgentTokenDto,
} from '@/lib/api/arenas'
import { paginateInMemory } from '@/lib/api/pagination'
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

// same semantics as the route: ILIKE contains, `q` only looks at the name
export async function listArenas({
  page,
  limit,
  cidade,
  q,
}: ListArenasParams): Promise<ListArenasResponse> {
  await delay()
  const cityTerm = cidade ? normalize(cidade.trim()) : ''
  const nameTerm = q ? normalize(q.trim()) : ''
  const rows: ArenaDto[] = ARENAS.filter(
    (arena) =>
      (!cityTerm || normalize(arena.cidade).includes(cityTerm)) &&
      (!nameTerm || normalize(arena.nome).includes(nameTerm)),
  ).map((arena) => ({ ...arena }))
  return paginateInMemory(rows, { page, limit })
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
  const arena = ARENAS.find((item) => item.id === arenaId)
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
  const cityTerm = cidade ? normalize(cidade.trim()) : ''
  const nameTerm = q ? normalize(q.trim()) : ''
  const rows: ArenaAgentTokenDto[] = ARENAS.filter(
    (arena) =>
      (!cityTerm || normalize(arena.cidade).includes(cityTerm)) &&
      (!nameTerm || normalize(arena.nome).includes(nameTerm)),
  ).map((arena) => ({
    id: arena.id,
    codigo: arena.codigo,
    nome: arena.nome,
    cidade: arena.cidade,
    agent: agents.get(arena.id) ?? null,
  }))
  return paginateInMemory(rows, { page, limit })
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
