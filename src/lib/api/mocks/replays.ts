import { AxiosError, type AxiosResponse } from 'axios'

import { paginateInMemory } from '@/lib/api/pagination'
import type {
  CreateReplayBody,
  CreateReplayResponse,
  DeleteReplayBody,
  DeleteReplayResponse,
  ListReplaysParams,
  ListReplaysResponse,
  ReplayDetailDto,
  ReplayDownloadDto,
  ReplayDto,
} from '@/lib/api/replays'
import { getMockSession } from '@/lib/auth/session'
import { localDateKey } from '@/lib/dates'
import { UserFacingError } from '@/lib/errors'
import { REPLAY_VIEWS } from '@/lib/mocks'
import { REPLAY_DURATION_SECONDS } from '@/lib/types'

const MOCK_DELAY_MS = 400

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

// mock owner rule: every replay belongs to the mock manager, so CLI and ADM
// may delete and USR may not
function mockCanDelete(): boolean {
  const role = getMockSession()?.role
  return role === 'CLI' || role === 'ADM'
}

function toReplayDto(view: (typeof REPLAY_VIEWS)[number]): ReplayDto {
  const recorded = new Date(view.recordedAt)
  // wall-clock in local time, like the real columns: the day the filter sends
  // (localDateKey of the chosen day) is the day recordingDate carries
  const date = localDateKey(recorded)
  const time = [
    recorded.getHours(),
    recorded.getMinutes(),
    recorded.getSeconds(),
  ]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
  return {
    id: view.id,
    courtId: view.court.id,
    downloadUrl: view.arquivoUrl,
    thumbnailUrl: view.thumbnailUrl || null,
    recordingDate: date,
    recordingTime: time,
    createdAt: view.recordedAt,
    expiresAt: view.expiresAt,
    status: view.status,
    courtName: view.court.nome,
    arenaName: view.arena.nome,
    city: view.city,
    // backend always sends duration; mock uses the RF-05 constant as fallback
    duration: view.duration ?? REPLAY_DURATION_SECONDS,
    // same envelope as the api, so mock mode exercises the sponsor badge
    // through the same projection the backend feeds
    sponsors: view.sponsor
      ? [
          {
            id: view.sponsor.id,
            name: view.sponsor.nome,
            imageUrl: view.sponsor.fotoUrl,
          },
        ]
      : [],
    canDelete: mockCanDelete(),
  }
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

// same semantics as the route: ILIKE contains on city and court name, exact
// match on the day, newest first
export async function listReplays({
  page,
  limit,
  courtId,
  city,
  courtName,
  date,
}: ListReplaysParams): Promise<ListReplaysResponse> {
  await delay()
  const cityTerm = city ? normalize(city.trim()) : ''
  const courtTerm = courtName ? normalize(courtName.trim()) : ''
  const rows = REPLAY_VIEWS.map(toReplayDto)
    .filter(
      (dto) =>
        (!courtId || dto.courtId === courtId) &&
        (!cityTerm || normalize(dto.city ?? '').includes(cityTerm)) &&
        (!courtTerm || normalize(dto.courtName ?? '').includes(courtTerm)) &&
        (!date || dto.recordingDate === date),
    )
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
  return paginateInMemory(rows, { page, limit })
}

// the real route answers 404 for anything not available or already expired
function notFound(): AxiosError {
  return httpError(404, 'Replay não encontrado')
}

// same wire shape as the backend, so the dialog's message mapping sees a real
// envelope instead of the raw "Request failed with status code 404"
function httpError(status: number, message: string): AxiosError {
  return new AxiosError(
    `Request failed with status code ${status}`,
    'ERR_BAD_REQUEST',
    undefined,
    undefined,
    {
      status,
      statusText: status === 403 ? 'Forbidden' : 'Not Found',
      data: { message },
      headers: {},
      config: {} as AxiosResponse['config'],
    },
  )
}

export async function getReplay(
  id: string,
): Promise<{ data: ReplayDetailDto }> {
  await delay()
  const view = REPLAY_VIEWS.find((r) => r.id === id)
  const expired = view?.expiresAt
    ? new Date(view.expiresAt).getTime() <= Date.now()
    : false
  if (!view || view.status !== 'available' || expired) throw notFound()
  return {
    data: {
      id: view.id,
      court: { id: view.court.id, name: view.court.nome },
      city: view.city,
      recordedAt: view.recordedAt,
      // backend always sends duration; mock uses the RF-05 constant as fallback
      duration: view.duration ?? REPLAY_DURATION_SECONDS,
      videoUrl: view.arquivoUrl,
      thumbnailUrl: view.thumbnailUrl || null,
      expiresAt: view.expiresAt,
      canDelete: mockCanDelete(),
    },
  }
}

export async function createReplay(
  _body: CreateReplayBody,
): Promise<CreateReplayResponse> {
  await delay()
  // mock simples: devolve o primeiro replay disponível
  const view = REPLAY_VIEWS[0]
  return { data: toReplayDto(view) }
}

export async function getReplayDownload(
  id: string,
): Promise<{ data: ReplayDownloadDto }> {
  await delay()
  const view = REPLAY_VIEWS.find((r) => r.id === id)
  if (!view) {
    throw new UserFacingError('Replay não encontrado')
  }
  return {
    data: {
      id: view.id,
      fileName: `replay-${view.id}.mp4`,
      downloadUrl: view.arquivoUrl,
    },
  }
}

// these two ids seed the errors the real route answers, so playwright can
// exercise the messages: 1004 answers 403 (the logged-in manager is not the
// court owner) and 1005 answers 404 on the first delete (it already left the
// server, the client list is the stale one) — and 1005 drops out of the
// listing, the same way the real backend behaves
export async function deleteReplay(
  id: string,
  _body: DeleteReplayBody,
): Promise<DeleteReplayResponse> {
  await delay()

  if (id === '1004') throw httpError(403, 'Você não é o gestor desta quadra')

  if (id === '1005') {
    const index = REPLAY_VIEWS.findIndex((r) => r.id === id)
    if (index !== -1) {
      ;(REPLAY_VIEWS as Array<(typeof REPLAY_VIEWS)[number]>).splice(index, 1)
      throw httpError(404, 'Este replay já foi excluído ou expirou')
    }
  }

  const index = REPLAY_VIEWS.findIndex((r) => r.id === id)
  if (index === -1) throw httpError(404, 'Replay não encontrado')

  // remove from the mock set so the next fetch no longer lists it
  ;(REPLAY_VIEWS as Array<(typeof REPLAY_VIEWS)[number]>).splice(index, 1)
  return { message: 'Replay excluído com sucesso' }
}
