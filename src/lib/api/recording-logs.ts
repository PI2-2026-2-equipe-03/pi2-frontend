import { env } from '@/env'
import * as mocks from '@/lib/api/mocks/recording-logs'
import { customInstance } from '@/lib/api/mutator/axios-instance'
import {
  compactParams,
  type PageParams,
  type PaginatedResponse,
} from '@/lib/api/pagination'

export type RecordingLogDto = {
  id: string
  idCamera: string | null
  idReplay: string | null
  origem: 'botoeira' | 'api'
  resultado: 'sucesso' | 'falha'
  erroMensagem: string | null
  criadoEm: string
}

export type ListRecordingLogsParams = PageParams & {
  resultado?: 'sucesso' | 'falha'
}

export type ListRecordingLogsResponse = PaginatedResponse<RecordingLogDto>

export function listRecordingLogs(
  courtId: string,
  params: ListRecordingLogsParams,
) {
  if (env.VITE_USE_MOCKS) return mocks.listRecordingLogs(courtId, params)
  return customInstance<ListRecordingLogsResponse>({
    url: `/courts/${courtId}/recording-logs`,
    method: 'GET',
    params: compactParams(params),
  })
}
