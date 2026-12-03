import { env } from '@/env'
import * as mocks from '@/lib/api/mocks/cameras'
import { customInstance } from '@/lib/api/mutator/axios-instance'
import type { CameraStatus } from '@/lib/types'

export type CameraDto = {
  id: string
  quadraId: string
  identificador: string
  status: CameraStatus
}

export type CreateCameraBody = {
  quadraId: string
  identificador: string
  status?: CameraStatus
}

export type UpdateCameraBody = {
  identificador?: string
  status?: CameraStatus
}

type ListCamerasResponse = {
  data: CameraDto[]
}

type CreateCameraResponse = {
  data: CameraDto
}

export type ListCamerasParams = {
  quadraId?: string
  status?: CameraStatus
}

// GET /cameras has no pagination and no owner scoping: the management screen
// needs every camera to build the quadra → camera map, so the public call
// stays parameterless (the params only exist for the mock's shaped filter)
export function listCameras() {
  if (env.VITE_USE_MOCKS) return mocks.listCameras()
  return customInstance<ListCamerasResponse>({
    url: '/cameras',
    method: 'GET',
  })
}

export function createCamera(body: CreateCameraBody) {
  if (env.VITE_USE_MOCKS) return mocks.createCamera(body)
  return customInstance<CreateCameraResponse>({
    url: '/cameras',
    method: 'POST',
    data: body,
  })
}

export function updateCamera(id: string, body: UpdateCameraBody) {
  if (env.VITE_USE_MOCKS) return mocks.updateCamera(id, body)
  return customInstance<CreateCameraResponse>({
    url: `/cameras/${id}`,
    method: 'PATCH',
    data: body,
  })
}

export function deleteCamera(id: string) {
  if (env.VITE_USE_MOCKS) return mocks.deleteCamera(id)
  return customInstance<{ message: string }>({
    url: `/cameras/${id}`,
    method: 'DELETE',
  })
}
