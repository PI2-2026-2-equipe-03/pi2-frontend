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

// GET /arenas/mine: the management list. ADM sees every arena, CLI only its
// own, USR gets 403. kept apart from listArenas on purpose: GET /arenas is the
// public showcase and has no scope (pi2-backend 78fe948)
export function listMyArenas(params: ListArenasParams) {
  if (env.VITE_USE_MOCKS) return mocks.listMyArenas(params)
  return customInstance<ListArenasResponse>({
    url: '/arenas/mine',
    method: 'GET',
    params: compactParams(params),
  })
}

// POST /arenas: clienteId is left out on purpose. a CLI is identified by the
// session; an ADM would have to send one and there is no route to list
// managers (pi2-backend#81), so the front does not offer the admin path
export type CreateArenaBody = {
  nome: string
  cidade: string
  endereco: string
  fotoUrl?: string | null
  clienteId?: string
}

// PATCH /arenas/:id: every key optional and no clienteId (.strict() answers
// 400). a key that is absent keeps the column; fotoUrl: null clears it
export type UpdateArenaBody = Partial<CreateArenaBody>

export function createArena(body: CreateArenaBody) {
  if (env.VITE_USE_MOCKS) return mocks.createArena(body)
  return customInstance<{ data: ArenaDto }>({
    url: '/arenas',
    method: 'POST',
    data: body,
  })
}

export function updateArena(id: string, body: UpdateArenaBody) {
  if (env.VITE_USE_MOCKS) return mocks.updateArena(id, body)
  return customInstance<{ data: ArenaDto }>({
    url: `/arenas/${id}`,
    method: 'PATCH',
    data: body,
  })
}

// 409 when the arena still has courts: not an unexpected failure, the likely path
export function deleteArena(id: string) {
  if (env.VITE_USE_MOCKS) return mocks.deleteArena(id)
  return customInstance<{ message: string }>({
    url: `/arenas/${id}`,
    method: 'DELETE',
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
