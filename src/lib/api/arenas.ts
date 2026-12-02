import { env } from '@/env'
import * as mocks from '@/lib/api/mocks/arenas'
import { customInstance } from '@/lib/api/mutator/axios-instance'
import {
  compactParams,
  type PageParams,
  type PaginatedResponse,
} from '@/lib/api/pagination'

export type ArenaDto = {
  id: string
  codigo: string
  clienteId: string
  nome: string
  cidade: string
  endereco: string
  // backend ainda não popula foto de arena
  fotoUrl: string | null
}

export type ListArenasParams = PageParams & {
  cidade?: string
  q?: string
}

export type ListArenasResponse = PaginatedResponse<ArenaDto>

export function listArenas(params: ListArenasParams) {
  if (env.VITE_USE_MOCKS) return mocks.listArenas(params)
  return customInstance<ListArenasResponse>({
    url: '/arenas',
    method: 'GET',
    params: compactParams(params),
  })
}

// GET /arenas/agent-tokens (ADM): agent null = arena sem token ativo
export type ArenaAgentTokenDto = {
  id: string
  codigo: string
  nome: string
  cidade: string
  agent: {
    id: string
    createdAt: string
    lastContactAt: string | null
  } | null
}

export type ListArenaAgentTokensResponse = PaginatedResponse<ArenaAgentTokenDto>

// POST /arenas/:id/agent-token: the only response that ever carries the token
export type IssuedAgentTokenDto = {
  agentId: string
  arenaId: string
  arenaCode: string
  token: string
  revokedAgents: number
}

export type RevokedAgentTokenDto = {
  arenaId: string
  arenaCode: string
  revokedAgents: number
}

export function listArenaAgentTokens(params: ListArenasParams) {
  if (env.VITE_USE_MOCKS) return mocks.listArenaAgentTokens(params)
  return customInstance<ListArenaAgentTokensResponse>({
    url: '/arenas/agent-tokens',
    method: 'GET',
    params: compactParams(params),
  })
}

export function issueAgentToken(arenaId: string) {
  if (env.VITE_USE_MOCKS) return mocks.issueAgentToken(arenaId)
  return customInstance<IssuedAgentTokenDto>({
    url: `/arenas/${arenaId}/agent-token`,
    method: 'POST',
  })
}

export function revokeAgentToken(arenaId: string) {
  if (env.VITE_USE_MOCKS) return mocks.revokeAgentToken(arenaId)
  return customInstance<RevokedAgentTokenDto>({
    url: `/arenas/${arenaId}/agent-token`,
    method: 'DELETE',
  })
}

const ALL_ARENAS_PAGE_SIZE = 100
// hard ceiling (500 arenas): a loop over server-controlled data needs one
const ALL_ARENAS_MAX_PAGES = 5

// exists because there is no GET /cities and GET /courts does not return the
// arena name, so city options, court -> arena joins and search suggestions need
// every arena. the real fix is the cities route (B-11); until then this is the
// explicit, bounded place where the whole set gets downloaded.
export async function listAllArenas(): Promise<ArenaDto[]> {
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
