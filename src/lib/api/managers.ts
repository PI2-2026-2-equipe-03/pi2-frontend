import { env } from '@/env'
import * as mocks from '@/lib/api/mocks/managers'
import { customInstance } from '@/lib/api/mutator/axios-instance'
import {
  compactParams,
  type PageParams,
  type PaginatedResponse,
} from '@/lib/api/pagination'

export type ManagerDto = {
  id: string
  name: string
  email: string
}

export type ListManagersParams = PageParams & {
  q?: string
}

export type ListManagersResponse = PaginatedResponse<ManagerDto>

export function listManagers(params: ListManagersParams) {
  if (env.VITE_USE_MOCKS) return mocks.listManagers(params)
  return customInstance<ListManagersResponse>({
    url: '/managers',
    method: 'GET',
    params: compactParams(params),
  })
}
