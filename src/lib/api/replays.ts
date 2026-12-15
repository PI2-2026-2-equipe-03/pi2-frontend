import { env } from '@/env'
import * as mocks from '@/lib/api/mocks/replays'
import { customInstance } from '@/lib/api/mutator/axios-instance'
import {
  compactParams,
  type PageParams,
  type PaginatedResponse,
} from '@/lib/api/pagination'

// english field names on purpose: this is the api contract (r.patrocinadores
// AS sponsors), not the domain model
export type ReplaySponsorDto = {
  id: string
  name: string
  imageUrl: string | null
}

export type ReplayDto = {
  id: string
  courtId: string
  downloadUrl: string | null
  // url temporária; ausente em backend antigo, null em vídeo de url externa
  thumbnailUrl?: string | null
  recordingDate?: string
  recordingTime?: string
  createdAt?: string
  expiresAt?: string | null
  status: string
  courtName?: string
  arenaName?: string
  city?: string
  // both are always sent now that duracao_segundos and patrocinadores exist
  // (B-00 is fixed)
  duration: number
  sponsors: ReplaySponsorDto[]
  // the backend decides who may delete; absent on an old backend, and then the
  // delete action stays hidden
  canDelete?: boolean
}

// GET /replays/:id has its own projection, not the list item's
export type ReplayDetailDto = {
  id: string
  court: { id: string; name: string }
  city: string
  // iso datetime; the backend builds it from data_geracao + hora_geracao
  recordedAt: string
  duration: number
  videoUrl: string
  thumbnailUrl?: string | null
  expiresAt: string | null
  canDelete?: boolean
}

// o backend responde só { id, downloadUrl }; o nome do arquivo fica por conta
// de quem consome.
export type ReplayDownloadDto = {
  id: string
  fileName?: string
  downloadUrl: string
}

export type CreateReplayBody = {
  courtId: string
}

export type CreateReplayResponse = {
  data: ReplayDto
}

export type ListReplaysParams = PageParams & {
  courtId?: string
  city?: string
  courtName?: string
  // YYYY-MM-DD, the recording day
  date?: string
}

export type ListReplaysResponse = PaginatedResponse<ReplayDto>

type ReplayDetailResponse = {
  data: ReplayDetailDto
}

type ReplayDownloadResponse = {
  data: ReplayDownloadDto
}

// `time` is deliberately not a param: the api matches the exact minute, while
// the ui filters by one-hour bands, so that narrowing stays on the client
export function listReplays(params: ListReplaysParams) {
  if (env.VITE_USE_MOCKS) return mocks.listReplays(params)
  return customInstance<ListReplaysResponse>({
    url: '/replays',
    method: 'GET',
    params: compactParams(params),
  })
}

export function getReplay(id: string) {
  if (env.VITE_USE_MOCKS) return mocks.getReplay(id)
  return customInstance<ReplayDetailResponse>({
    url: `/replays/${id}`,
    method: 'GET',
  })
}

export function createReplay(body: CreateReplayBody) {
  if (env.VITE_USE_MOCKS) return mocks.createReplay(body)
  return customInstance<CreateReplayResponse>({
    url: '/replays',
    method: 'POST',
    data: body,
  })
}

export function getReplayDownload(id: string) {
  if (env.VITE_USE_MOCKS) return mocks.getReplayDownload(id)
  return customInstance<ReplayDownloadResponse>({
    url: `/replays/${id}/download`,
    method: 'GET',
  })
}

export type DeleteReplayBody = {
  reason: string
}

export type DeleteReplayResponse = {
  message: string
}

export function deleteReplay(id: string, body: DeleteReplayBody) {
  if (env.VITE_USE_MOCKS) return mocks.deleteReplay(id, body)
  return customInstance<DeleteReplayResponse>({
    url: `/replays/${id}`,
    method: 'DELETE',
    data: body,
  })
}
