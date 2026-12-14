// ponto único de leitura de cada domínio
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'

import {
  createArena,
  deleteArena,
  issueAgentToken,
  listAllArenas,
  listArenaAgentTokens,
  listArenas,
  type ListArenasParams,
  listMyArenas,
  revokeAgentToken,
  updateArena,
  type UpdateArenaBody,
} from '@/lib/api/arenas'
import {
  type CameraCompositionDto,
  getComposition,
  resetComposition,
  saveComposition,
  type SaveCompositionBody,
  setCameraFrame,
  type SetCameraFrameBody,
} from '@/lib/api/camera-composition'
import {
  createCamera,
  deleteCamera,
  listCameras,
  updateCamera,
} from '@/lib/api/cameras'
import { type UpdateCameraBody } from '@/lib/api/cameras'
import {
  createManagerRequest,
  listManagerRequests,
  type ListManagerRequestsParams,
  type ManagerRequestBody,
  reviewManagerRequest,
  type ReviewManagerRequestBody,
} from '@/lib/api/manager-requests'
import { listManagers, type ListManagersParams } from '@/lib/api/managers'
import {
  toArena,
  toArenaAgentStatus,
  toCamera,
  toCompositionView,
  toPatrocinador,
  toPatrocinadorByCourt,
  toQuadra,
  toRecordingLog,
  toReplayDetailView,
  toReplayView,
} from '@/lib/api/mappers'
import { getMe } from '@/lib/api/me'
import { getAdminMetrics, getManagerMetrics } from '@/lib/api/metrics'
import type { PaginationDto } from '@/lib/api/pagination'
import {
  createPatrocinador,
  deletePatrocinador,
  listPatrocinadores,
  updatePatrocinador,
  type UpdatePatrocinadorBody,
} from '@/lib/api/patrocinadores'
import {
  createQuadra,
  deleteQuadra,
  listMyQuadras,
  listQuadras,
  type ListQuadrasParams,
  updateQuadra,
} from '@/lib/api/quadras'
import { type UpdateQuadraBody } from '@/lib/api/quadras'
import {
  listRecordingLogs,
  type ListRecordingLogsParams,
} from '@/lib/api/recording-logs'
import {
  deleteReplay,
  type DeleteReplayBody,
  getReplay,
  listReplays,
  type ListReplaysParams,
  type ReplayDto,
} from '@/lib/api/replays'
import { getApiErrorMessage } from '@/lib/errors'
import { INFINITE_PAGE_SIZE, useServerInfiniteList } from '@/lib/infinite-list'
import type {
  Arena,
  ArenaAgentStatus,
  Camera,
  Id,
  PatrocinadorByCourt,
  PatrocinadorView,
  Quadra,
  RecordingLog,
  ReplayDetailView,
  ReplayView,
} from '@/lib/types'
import { useDeferredDelete } from '@/lib/use-deferred-delete'

// `arenas`, `quadras` and `replays` stay as prefixes (invalidation hits every
// variant); the factories below carry the params, so each filter and page
// combination has its own cache entry
export const queryKeys = {
  me: ['me'] as const,
  arenas: ['arenas'] as const,
  arenaList: (params: ListArenasParams) => ['arenas', 'list', params] as const,
  arenasAll: ['arenas', 'all'] as const,
  arenaAgentTokens: ['arenas', 'agent-tokens'] as const,
  arenaAgentTokenList: (params: ListArenasParams) =>
    ['arenas', 'agent-tokens', params] as const,
  quadras: ['quadras'] as const,
  quadraList: (params: ListQuadrasParams) =>
    ['quadras', 'list', params] as const,
  cameras: ['cameras'] as const,
  cameraComposition: (id: string | undefined) =>
    ['cameras', 'composition', id] as const,
  patrocinadores: ['patrocinadores'] as const,
  replays: ['replays'] as const,
  replayList: (params: ListReplaysParams) =>
    ['replays', 'list', params] as const,
  replaysByCourt: (
    courtId: string | undefined,
    params: Omit<ListReplaysParams, 'courtId'>,
  ) => ['replays', 'by-court', courtId, params] as const,
  replaysInfinite: (params: ReplayFilters) =>
    ['replays', 'infinite', params] as const,
  replayFeatured: ['replays', 'featured'] as const,
  replay: (id: string | undefined) => ['replays', 'detail', id] as const,
  recordingLogs: ['recording-logs'] as const,
  recordingLogsByCourt: (
    courtId: string | undefined,
    params: ListRecordingLogsParams,
  ) => ['recording-logs', 'by-court', courtId, params] as const,
  adminMetrics: ['metrics', 'admin'] as const,
  managerMetrics: ['metrics', 'manager'] as const,
  managerRequests: ['manager-requests'] as const,
  managerRequestList: (params: ListManagerRequestsParams) =>
    ['manager-requests', 'list', params] as const,
  managers: ['managers'] as const,
  managerList: (params: ListManagersParams) =>
    ['managers', 'list', params] as const,
}

export function useCurrentUser(enabled = true) {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: getMe,
    enabled,
    select: (response) => response.data,
  })
}

export type Page<T> = { items: T[]; pagination: PaginationDto }

// one page of arenas. the lists that only need "all of them" (city options,
// joins, suggestions) use useAllArenas instead
export function useArenas(params: ListArenasParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.arenaList(params),
    enabled,
    queryFn: () => listArenas(params),
    // keeps the previous page on screen while the next one loads
    placeholderData: keepPreviousData,
    select: (response): Page<Arena> => ({
      items: response.data.map(toArena),
      pagination: response.pagination,
    }),
  })
}

// every arena, walking the pages with a hard ceiling (see listAllArenas)
export function useAllArenas() {
  return useQuery({
    queryKey: queryKeys.arenasAll,
    queryFn: listAllArenas,
    select: (data): Arena[] => data.map(toArena),
  })
}

// ADM only: arenas with the agent token status (never the token itself)
export function useArenaAgentTokens(params: ListArenasParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.arenaAgentTokenList(params),
    enabled,
    queryFn: () => listArenaAgentTokens(params),
    placeholderData: keepPreviousData,
    select: (response): Page<ArenaAgentStatus> => ({
      items: response.data.map(toArenaAgentStatus),
      pagination: response.pagination,
    }),
  })
}

// not optimistic: the token only exists in the response, and the status column
// must show what the server really did
export function useIssueAgentToken() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: issueAgentToken,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.arenaAgentTokens }),
  })
}

export function useRevokeAgentToken() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: revokeAgentToken,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.arenaAgentTokens }),
  })
}

export function useQuadras(params: ListQuadrasParams = {}) {
  return useQuery({
    queryKey: queryKeys.quadraList(params),
    queryFn: () => listQuadras(params),
    select: (response): Quadra[] => response.data.map(toQuadra),
  })
}

export function useCameras() {
  return useQuery({
    queryKey: queryKeys.cameras,
    queryFn: listCameras,
    select: (response): Camera[] => response.data.map(toCamera),
  })
}

// hoisted: a stable select keeps the result referentially equal between renders
const selectComposition = (response: { data: CameraCompositionDto }) =>
  toCompositionView(response.data)

// the editor owns the draft, so the server copy must not refetch under it
export function useCameraComposition(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.cameraComposition(id),
    queryFn: () => getComposition(id!),
    enabled: Boolean(id),
    select: selectComposition,
    refetchOnWindowFocus: false,
    retry: false,
    staleTime: 0,
  })
}

export function useSaveComposition(cameraId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: SaveCompositionBody) => saveComposition(cameraId, body),
    onSuccess: (response) =>
      queryClient.setQueryData(queryKeys.cameraComposition(cameraId), response),
  })
}

export function useResetComposition(cameraId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => resetComposition(cameraId),
    // DELETE answers only { message }: the inherited state comes from a refetch
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.cameraComposition(cameraId),
      }),
  })
}

export function useSetCameraFrame(cameraId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: SetCameraFrameBody) => setCameraFrame(cameraId, body),
    onSuccess: (response) =>
      queryClient.setQueryData(queryKeys.cameraComposition(cameraId), response),
  })
}

export function usePatrocinadores() {
  return useQuery({
    queryKey: queryKeys.patrocinadores,
    queryFn: listPatrocinadores,
    select: (response): PatrocinadorView[] => response.data.map(toPatrocinador),
  })
}

export function useCreatePatrocinador() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createPatrocinador,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.patrocinadores }),
  })
}

export function useUpdatePatrocinador() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdatePatrocinadorBody }) =>
      updatePatrocinador(id, body),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.patrocinadores }),
  })
}

export function useReplays(params: ListReplaysParams) {
  return useQuery({
    queryKey: queryKeys.replayList(params),
    queryFn: () => listReplays(params),
    select: (response): Page<ReplayView> => ({
      items: response.data.map(toReplayView),
      pagination: response.pagination,
    }),
  })
}

export type ReplayFilters = Omit<ListReplaysParams, 'page' | 'limit'>

// the replay list screen: pages are fetched as the user scrolls
export function useReplaysInfinite(filters: ReplayFilters, enabled = true) {
  return useServerInfiniteList<ReplayDto, ReplayView>({
    queryKey: queryKeys.replaysInfinite(filters),
    fetchPage: (page) =>
      listReplays({ ...filters, page, limit: INFINITE_PAGE_SIZE }),
    select: toReplayView,
    enabled,
  })
}

// the api sorts by recording date desc, so the newest replay is the first item
// of a page of one. own key: the unfiltered list screen must not share it
export function useFeaturedReplay() {
  return useQuery({
    queryKey: queryKeys.replayFeatured,
    queryFn: () => listReplays({ page: 1, limit: 1 }),
    select: (response): ReplayView | undefined => {
      const [newest] = response.data
      return newest ? toReplayView(newest) : undefined
    },
  })
}

// the detail has its own route, so a shared link opens without the list
export function useReplay(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.replay(id),
    queryFn: () => getReplay(id ?? ''),
    enabled: Boolean(id),
    select: (response): ReplayDetailView => toReplayDetailView(response.data),
  })
}

// cada rota só aceita o seu perfil: disparar a outra abriria o modal de 403
export function useAdminMetrics(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.adminMetrics,
    queryFn: getAdminMetrics,
    enabled,
  })
}

export function useManagerMetrics(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.managerMetrics,
    queryFn: getManagerMetrics,
    enabled,
  })
}

export function useCreateManagerRequest() {
  return useMutation({
    mutationFn: (body: ManagerRequestBody) => createManagerRequest(body),
  })
}

// exclusões são otimistas e postergadas (ver use-deferred-delete.ts): a linha
// sai da lista na hora e o DELETE só parte quando a janela de "Desfazer" fecha.
// as listas guardam o envelope `{ data }`, então a remoção age sobre ele.
export function useDeleteQuadra() {
  return useDeferredDelete({
    kind: 'quadra',
    listKey: queryKeys.quadras,
    request: deleteQuadra,
    // o cascade do banco leva junto câmeras, vínculos de patrocínio e replays
    invalidate: [
      queryKeys.quadras,
      queryKeys.cameras,
      queryKeys.patrocinadores,
      queryKeys.replays,
    ],
  })
}

export function useDeleteCamera() {
  return useDeferredDelete({
    kind: 'camera',
    listKey: queryKeys.cameras,
    request: deleteCamera,
    invalidate: [queryKeys.cameras],
  })
}

export function useDeletePatrocinador() {
  return useDeferredDelete({
    kind: 'patrocinador',
    listKey: queryKeys.patrocinadores,
    request: deletePatrocinador,
    invalidate: [queryKeys.patrocinadores],
  })
}

// não existe GET /cidades ainda; a lista sai das arenas, deduplicada e ordenada.
// quando o endpoint existir, só esta função muda.
export function citiesFromArenas(arenas: readonly Arena[]): string[] {
  const unique = new Set<string>()
  for (const arena of arenas) {
    const city = arena.cidade?.trim()
    if (city) unique.add(city)
  }
  return [...unique].sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

export function indexById<T extends { id: Id }>(
  items: readonly T[],
): Map<Id, T> {
  return new Map(items.map((item) => [item.id, item]))
}

// deleting a replay is not optimistic: the typed reason goes in the DELETE
// body, becomes an audit record, and 403 is an expected answer (the logged-in
// manager is not always the court owner). invalidation is by the `replays`
// prefix because a replay lives in four caches: list, infinite, featured and
// detail.
export function useDeleteReplay() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: DeleteReplayBody }) =>
      deleteReplay(id, body),
    onSuccess: () => {
      toast.success('Replay excluído com sucesso')
    },
    // the 404 case is a client cache that went stale (someone else deleted the
    // replay), so the list is refreshed on the failure too — only 403 leaves
    // the row alone, since nothing changed on the server
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.replays })
    },
  })
}

// arena writes are not optimistic: delete answers 409 when the arena still has
// courts, and a row that vanished only to come back would read as a bug. the
// `arenas` prefix covers the page, the "all" list and the agent status list
export function useCreateArena() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createArena,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.arenas }),
  })
}

export function useUpdateArena() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateArenaBody }) =>
      updateArena(id, body),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.arenas }),
  })
}

export function useDeleteArena() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteArena,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.arenas }),
  })
}

// manager request moderation (ADM-only)
export type { ManagerRequestListItem } from '@/lib/api/manager-requests'

export function useManagerRequests(params: ListManagerRequestsParams = {}) {
  return useQuery({
    queryKey: queryKeys.managerRequestList(params),
    queryFn: () => listManagerRequests(params),
    select: (response) => response.data,
  })
}

export function useReviewManagerRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: number
      body: ReviewManagerRequestBody
    }) => reviewManagerRequest(id, body),
    onSuccess: (_data, variables) => {
      toast.success(
        variables.body.status === 'APPROVED'
          ? 'Solicitação aprovada'
          : 'Solicitação recusada',
      )
    },
    onError: (error) => {
      // 409 (já analisada por outro admin) chega aqui com a mensagem do backend
      toast.error(
        getApiErrorMessage(error, 'Não foi possível analisar a solicitação'),
      )
    },
    // invalidate by prefix: the list has different entries per status filter
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.managerRequests,
      })
    },
  })
}

// quadra/camera writes are not optimistic: the row shows what the server
// really stored, and the prefix covers every filter/page combination.
// invalidation by prefix (never setQueryData with an exact key) — the F5-15
// and FM-08 cache-key defect came from that.
export function useCreateQuadra() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createQuadra,
    onSuccess: () => {
      toast.success('Quadra criada com sucesso')
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.quadras }),
  })
}

export function useUpdateQuadra() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateQuadraBody }) =>
      updateQuadra(id, body),
    onSuccess: () => {
      toast.success('Quadra atualizada com sucesso')
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.quadras }),
  })
}

export function useCreateCamera() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createCamera,
    onSuccess: () => {
      toast.success('Câmera vinculada com sucesso')
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.cameras }),
  })
}

export function useUpdateCamera() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateCameraBody }) =>
      updateCamera(id, body),
    onSuccess: () => {
      toast.success('Câmera atualizada com sucesso')
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.cameras }),
  })
}

// management list (GET /arenas/mine), scoped by the backend. the key keeps the
// `arenas` prefix so every arena write invalidates it too
export function useMyArenas(params: ListArenasParams, enabled = true) {
  return useQuery({
    queryKey: ['arenas', 'mine', params] as const,
    enabled,
    queryFn: () => listMyArenas(params),
    placeholderData: keepPreviousData,
    select: (response): Page<Arena> => ({
      items: response.data.map(toArena),
      pagination: response.pagination,
    }),
  })
}

// management list (GET /courts/mine), scoped by the backend. the key keeps the
// `quadras` prefix so every court write and the deferred delete reach it
export function useMyQuadras(params: ListQuadrasParams = {}) {
  return useQuery({
    queryKey: ['quadras', 'mine', params] as const,
    queryFn: () => listMyQuadras(params),
    select: (response): Quadra[] => response.data.map(toQuadra),
  })
}

const MY_ARENAS_ALL_PARAMS: ListArenasParams = { page: 1, limit: 100 }

// every arena the caller manages, for pickers and court -> arena joins. one
// page is enough here (a manager owns a handful), unlike the public list that
// useAllArenas has to walk. shares the cache entry of any screen asking for the
// same page
export function useAllMyArenas() {
  return useQuery({
    queryKey: ['arenas', 'mine', MY_ARENAS_ALL_PARAMS] as const,
    queryFn: () => listMyArenas(MY_ARENAS_ALL_PARAMS),
    select: (response): Arena[] => response.data.map(toArena),
  })
}

// replays filtered by court (for the admin court detail / management screens)
export function useReplaysByCourt(
  courtId: string | undefined,
  params: Omit<ListReplaysParams, 'courtId'> = { page: 1, limit: 10 },
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.replaysByCourt(courtId, params),
    enabled: enabled && Boolean(courtId),
    queryFn: () => listReplays({ ...params, courtId: courtId! }),
    placeholderData: keepPreviousData,
    select: (response): Page<ReplayView> => ({
      items: response.data.map(toReplayView),
      pagination: response.pagination,
    }),
  })
}

// sponsors filtered by court (for the admin court detail / management screens)
export function usePatrocinadoresByCourt(
  courtId: string | undefined,
  enabled = true,
) {
  return useQuery({
    // shares the full-collection cache entry with usePatrocinadores: the fetch is
    // the same request, and select() runs per observer. keying by court instead
    // would refetch /sponsors once per court the inspector visits.
    queryKey: queryKeys.patrocinadores,
    enabled: enabled && Boolean(courtId),
    queryFn: () => listPatrocinadores(),
    select: (response): PatrocinadorByCourt[] =>
      response.data
        .filter((s) => s.courtIds.includes(courtId!))
        .map(toPatrocinadorByCourt),
  })
}

// recording logs by court (ADM + CLI owner)
export function useRecordingLogsByCourt(
  courtId: string | undefined,
  params: ListRecordingLogsParams = { page: 1, limit: 10 },
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.recordingLogsByCourt(courtId, params),
    enabled: enabled && Boolean(courtId),
    queryFn: () => listRecordingLogs(courtId!, params),
    placeholderData: keepPreviousData,
    select: (response): Page<RecordingLog> => ({
      items: response.data.map(toRecordingLog),
      pagination: response.pagination,
    }),
  })
}

// cameras by court (for the admin court detail / management screens)
export function useCamerasByCourt(courtId: string | undefined, enabled = true) {
  return useQuery({
    // same sharing as usePatrocinadoresByCourt: one /cameras response serves every
    // court, so switching courts in the inspector costs no request
    queryKey: queryKeys.cameras,
    enabled: enabled && Boolean(courtId),
    queryFn: listCameras,
    select: (response): Camera[] =>
      response.data.filter((c) => c.quadraId === courtId).map(toCamera),
  })
}

// managers list (ADM only)
export function useManagers(params: ListManagersParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.managerList(params),
    enabled,
    queryFn: () => listManagers(params),
    placeholderData: keepPreviousData,
    select: (response): Page<{ id: Id; name: string; email: string }> => ({
      items: response.data,
      pagination: response.pagination,
    }),
  })
}
