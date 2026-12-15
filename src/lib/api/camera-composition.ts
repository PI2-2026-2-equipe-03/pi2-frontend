import { env } from '@/env'
import * as mocks from '@/lib/api/mocks/camera-composition'
import { customInstance } from '@/lib/api/mutator/axios-instance'
import type {
  AspectRatio,
  Background,
  Crop,
  VideoPosition,
} from '@/lib/composition-geometry'

// GET /cameras/:id/composition always answers 200 for an existing camera:
// `inherited: true` means "no row, the agent's own default applies"
export type CameraCompositionDto = {
  cameraId: string
  inherited: boolean
  aspectRatio: AspectRatio
  crop: Crop
  videoPosition: VideoPosition
  background: Background
  version: number | null
  updatedAt: string | null
  updatedBy: { id: string; name: string } | null
  applied: { version: number; at: string } | null
  frame: {
    url: string
    source: 'agent' | 'manual'
    width: number
    height: number
    capturedAt: string
  } | null
  agentLastSeenAt: string | null
}

// expectedVersion is required even when null (camera was inheriting)
export type SaveCompositionBody = {
  aspectRatio: AspectRatio
  crop: Crop
  videoPosition: VideoPosition
  background: Background
  expectedVersion: number | null
}

export type SetCameraFrameBody = {
  // chave devolvida por POST /uploads?context=frame (o backend recusa imageUrl)
  imageKey: string
  width: number
  height: number
}

type CompositionResponse = { data: CameraCompositionDto }

export function getComposition(cameraId: string) {
  if (env.VITE_USE_MOCKS) return mocks.getComposition(cameraId)
  return customInstance<CompositionResponse>({
    url: `/cameras/${cameraId}/composition`,
    method: 'GET',
  })
}

export function saveComposition(cameraId: string, body: SaveCompositionBody) {
  if (env.VITE_USE_MOCKS) return mocks.saveComposition(cameraId, body)
  return customInstance<CompositionResponse>({
    url: `/cameras/${cameraId}/composition`,
    method: 'PUT',
    data: body,
  })
}

export function resetComposition(cameraId: string) {
  if (env.VITE_USE_MOCKS) return mocks.resetComposition(cameraId)
  // DELETE answers { message }, so the caller refetches the inherited state
  return customInstance<{ message: string }>({
    url: `/cameras/${cameraId}/composition`,
    method: 'DELETE',
  })
}

export function setCameraFrame(cameraId: string, body: SetCameraFrameBody) {
  if (env.VITE_USE_MOCKS) return mocks.setCameraFrame(cameraId, body)
  return customInstance<CompositionResponse>({
    url: `/cameras/${cameraId}/frame`,
    method: 'PUT',
    data: body,
  })
}
