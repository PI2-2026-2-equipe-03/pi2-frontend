import { env } from '@/env'
import * as mocks from '@/lib/api/mocks/manager-requests'
import { customInstance } from '@/lib/api/mutator/axios-instance'

export type ManagerRequestBody = {
  cpf: string
  cnpj?: string
  companyName: string
  courtQuantity: number
  address: {
    street: string
    neighborhood: string
    zipCode: string
    city: string
    state: string
  }
}

export type ManagerRequestResponse = {
  id: number
  userId: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  message: string
}

export type ManagerRequestListItem = {
  id: number
  user: { id: string; name: string; email: string }
  cpf: string
  cnpj: string | null
  companyName: string
  courtQuantity: number
  address: {
    street: string
    neighborhood: string
    zipCode: string
    city: string
    state: string
  }
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  createdAt: string
  reviewedAt: string | null
  reviewedBy: string | null
}

export type ManagerRequestListResponse = {
  data: ManagerRequestListItem[]
}

export type ReviewManagerRequestBody = {
  status: 'APPROVED' | 'REJECTED'
}

export type ReviewManagerRequestResponse = {
  id: number
  userId: string
  status: 'APPROVED' | 'REJECTED'
  message: string
}

export type ListManagerRequestsParams = {
  status?: 'PENDING' | 'APPROVED' | 'REJECTED'
}

export function createManagerRequest(body: ManagerRequestBody) {
  if (env.VITE_USE_MOCKS) return mocks.createManagerRequest()
  return customInstance<ManagerRequestResponse>({
    url: '/manager-requests',
    method: 'POST',
    data: body,
  })
}

export function listManagerRequests(params: ListManagerRequestsParams = {}) {
  if (env.VITE_USE_MOCKS) return mocks.listManagerRequests(params)
  return customInstance<ManagerRequestListResponse>({
    url: '/manager-requests',
    method: 'GET',
    params,
  })
}

export function reviewManagerRequest(
  id: number,
  body: ReviewManagerRequestBody,
) {
  if (env.VITE_USE_MOCKS) return mocks.reviewManagerRequest(id, body)
  return customInstance<ReviewManagerRequestResponse>({
    url: `/manager-requests/${id}`,
    method: 'PATCH',
    data: body,
  })
}
