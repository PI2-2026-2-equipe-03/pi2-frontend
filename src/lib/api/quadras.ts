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
}

type ListQuadrasResponse = {
  data: QuadraDto[]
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

export function deleteQuadra(id: string) {
  if (env.VITE_USE_MOCKS) return mocks.deleteQuadra(id)
  return customInstance<{ message: string }>({
    url: `/courts/${id}`,
    method: 'DELETE',
  })
}
