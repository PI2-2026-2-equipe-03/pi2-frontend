import { env } from '@/env'
import * as mocks from '@/lib/api/mocks/quadras'
import { customInstance } from '@/lib/api/mutator/axios-instance'
import { compactParams } from '@/lib/api/pagination'

// backend usa "courts" (inglês) — o wrapper traduz para o domínio em pt
export type QuadraDto = {
  id: string
  arenaId: string
  nome: string
  disponivel: boolean
  fotoUrl: string | null
}

export type CreateQuadraBody = {
  arenaId: string
  nome: string
  fotoUrl?: string
}

export type UpdateQuadraBody = {
  nome?: string
  disponivel?: boolean
  fotoUrl?: string | null
}

type ListQuadrasResponse = {
  data: QuadraDto[]
}

type CreateQuadraResponse = {
  data: QuadraDto
}

// GET /courts is not paginated: no page/limit here
export type ListQuadrasParams = {
  arenaId?: string
  disponivel?: boolean
}

export function listQuadras(params: ListQuadrasParams = {}) {
  if (env.VITE_USE_MOCKS) return mocks.listQuadras(params)
  return customInstance<ListQuadrasResponse>({
    url: '/courts',
    method: 'GET',
    params: compactParams(params),
  })
}

// GET /courts/mine: the management list. ADM sees every court, CLI only the
// ones in its own arenas, USR gets 403. kept apart from listQuadras on purpose:
// GET /courts is the public showcase and has no scope. the schema is .strict()
// and takes only arenaId/disponivel, so page/limit would be a 400
export function listMyQuadras(params: ListQuadrasParams = {}) {
  if (env.VITE_USE_MOCKS) return mocks.listMyQuadras(params)
  return customInstance<ListQuadrasResponse>({
    url: '/courts/mine',
    method: 'GET',
    params: compactParams(params),
  })
}

export function createQuadra(body: CreateQuadraBody) {
  if (env.VITE_USE_MOCKS) return mocks.createQuadra(body)
  return customInstance<CreateQuadraResponse>({
    url: '/courts',
    method: 'POST',
    data: body,
  })
}

export function updateQuadra(id: string, body: UpdateQuadraBody) {
  if (env.VITE_USE_MOCKS) return mocks.updateQuadra(id, body)
  return customInstance<CreateQuadraResponse>({
    url: `/courts/${id}`,
    method: 'PATCH',
    data: body,
  })
}

export function deleteQuadra(id: string) {
  if (env.VITE_USE_MOCKS) return mocks.deleteQuadra(id)
  return customInstance<{ message: string }>({
    url: `/courts/${id}`,
    method: 'DELETE',
  })
}
