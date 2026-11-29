import { env } from '@/env'
import * as mocks from '@/lib/api/mocks/cameras'
import { customInstance } from '@/lib/api/mutator/axios-instance'

export type CameraDto = {
  id: string
  quadraId: string
  identificador: string
  status: string
}

type ListCamerasResponse = {
  data: CameraDto[]
}

export function listCameras() {
  if (env.VITE_USE_MOCKS) return mocks.listCameras()
  return customInstance<ListCamerasResponse>({
    url: '/cameras',
    method: 'GET',
  })
}

export function deleteCamera(id: string) {
  if (env.VITE_USE_MOCKS) return mocks.deleteCamera(id)
  return customInstance<{ message: string }>({
    url: `/cameras/${id}`,
    method: 'DELETE',
  })
}
