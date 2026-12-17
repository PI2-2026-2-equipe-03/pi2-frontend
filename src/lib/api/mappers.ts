import type { ArenaAgentTokenDto, ArenaDto } from '@/lib/api/arenas'
import type { CameraCompositionDto } from '@/lib/api/camera-composition'
import type { CameraDto } from '@/lib/api/cameras'
import type { PatrocinadorDto } from '@/lib/api/patrocinadores'
import type { QuadraDto } from '@/lib/api/quadras'
import type { RecordingLogDto } from '@/lib/api/recording-logs'
import type {
  ReplayDetailDto,
  ReplayDto,
  ReplaySponsorDto,
} from '@/lib/api/replays'
import { recordingInstant } from '@/lib/dates'
import {
  type Arena,
  type ArenaAgentStatus,
  type Camera,
  type CameraStatus,
  type CompositionView,
  type PatrocinadorByCourt,
  type PatrocinadorView,
  type Quadra,
  type RecordingLog,
  type ReplayDetailView,
  type ReplayStatus,
  type ReplayView,
} from '@/lib/types'

export function toArena(dto: ArenaDto): Arena {
  return {
    id: dto.id,
    codigo: dto.codigo,
    clienteId: dto.clienteId,
    nome: dto.nome,
    cidade: dto.cidade,
    endereco: dto.endereco,
    fotoUrl: dto.fotoUrl,
  }
}

export function toArenaAgentStatus(dto: ArenaAgentTokenDto): ArenaAgentStatus {
  return {
    id: dto.id,
    codigo: dto.codigo,
    nome: dto.nome,
    cidade: dto.cidade,
    agent: dto.agent
      ? {
          id: dto.agent.id,
          createdAt: dto.agent.createdAt,
          lastContactAt: dto.agent.lastContactAt,
        }
      : null,
  }
}

export function toQuadra(dto: QuadraDto): Quadra {
  return {
    id: dto.id,
    arenaId: dto.arenaId,
    nome: dto.nome,
    disponivel: dto.disponivel,
    fotoUrl: dto.fotoUrl,
  }
}

function mapCameraStatus(status: string): CameraStatus {
  const normalized = status.trim().toLowerCase()
  if (normalized === 'ativa' || normalized === 'manutencao') return normalized
  return 'inativa'
}

export function toCamera(dto: CameraDto): Camera {
  return {
    id: dto.id,
    quadraId: dto.quadraId,
    identificador: dto.identificador,
    status: mapCameraStatus(dto.status),
  }
}

export function toPatrocinador(dto: PatrocinadorDto): PatrocinadorView {
  return {
    id: dto.id,
    nome: dto.name,
    fotoUrl: dto.imageUrl,
    duracao: dto.duration,
    valor: dto.value,
    // backends before pi2-backend#97 send no scale; 1 is the agent's default
    escala: dto.scale ?? 1,
    quadraIds: dto.courtIds,
  }
}

function mapReplayStatus(status: string): ReplayStatus {
  const normalized = status.trim().toLowerCase()
  if (normalized === 'pendente' || normalized === 'pending') return 'pending'
  if (normalized === 'excluido' || normalized === 'deleted') return 'deleted'
  return 'available'
}

// same origin the detail route reads, so the list can no longer answer a
// different question than the card it opens
function toIsoDateTime(dto: {
  recordedAt?: string | null
  recordingDate?: string | null
  recordingTime?: string | null
  createdAt?: string | null
}): string {
  const instant = recordingInstant(dto)
  // no `new Date()` fallback on purpose: an unknown time is a gap the caller
  // sees, not a silent now()
  return instant ? instant.toISOString() : ''
}

// RN-05: the card has a single badge slot, and the badge is image-only, so the
// projection keeps the first sponsor that actually has a logo.
function toSponsorView(
  sponsors?: readonly ReplaySponsorDto[],
): ReplayView['sponsor'] {
  for (const sponsor of sponsors ?? []) {
    const fotoUrl = sponsor.imageUrl?.trim()
    if (fotoUrl) return { id: sponsor.id, nome: sponsor.name, fotoUrl }
  }
  return undefined
}

export function toReplayView(dto: ReplayDto): ReplayView {
  return {
    id: dto.id,
    court: { id: dto.courtId, nome: dto.courtName ?? `Quadra ${dto.courtId}` },
    arena: { nome: dto.arenaName ?? 'Arena' },
    city: dto.city ?? '',
    recordedAt: toIsoDateTime(dto),
    duration: dto.duration ?? null,
    // keeping the old `new Date()` default made every replay without a deadline
    // show up as expired
    expiresAt: dto.expiresAt ?? null,
    status: mapReplayStatus(dto.status),
    arquivoUrl: dto.downloadUrl ?? '',
    thumbnailUrl: dto.thumbnailUrl ?? '',
    sponsor: toSponsorView(dto.sponsors),
    // fail closed: only an explicit true shows the delete action
    canDelete: dto.canDelete === true,
  }
}

// its own projection on purpose: the detail route is not the list item with
// fewer fields, and sharing toReplayView would invite filling what it lacks
export function toReplayDetailView(dto: ReplayDetailDto): ReplayDetailView {
  return {
    id: dto.id,
    court: { id: dto.court.id, nome: dto.court.name },
    city: dto.city,
    recordedAt: toIsoDateTime(dto),
    duration: dto.duration ?? null,
    expiresAt: dto.expiresAt,
    arquivoUrl: dto.videoUrl,
    thumbnailUrl: dto.thumbnailUrl ?? '',
    canDelete: dto.canDelete === true,
  }
}

export function resolveMediaUrl(path: string): string {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path

  const base = import.meta.env.VITE_API_URL ?? '/api'
  const prefix = base.endsWith('/') ? base.slice(0, -1) : base
  const suffix = path.startsWith('/') ? path : `/${path}`
  return `${prefix}${suffix}`
}

export function toRecordingLog(dto: RecordingLogDto): RecordingLog {
  return {
    id: dto.id,
    idCamera: dto.idCamera,
    idReplay: dto.idReplay,
    origem: dto.origem,
    resultado: dto.resultado,
    erroMensagem: dto.erroMensagem,
    criadoEm: dto.criadoEm,
  }
}

export function toPatrocinadorByCourt(
  dto: PatrocinadorDto,
): PatrocinadorByCourt {
  return {
    id: dto.id,
    nome: dto.name,
    fotoUrl: dto.imageUrl,
    duracao: dto.duration,
    valor: dto.value,
    quadraIds: dto.courtIds,
  }
}

const toDate = (iso: string | null) => (iso ? new Date(iso) : null)

export function toCompositionView(dto: CameraCompositionDto): CompositionView {
  return {
    ...dto,
    updatedAt: toDate(dto.updatedAt),
    applied: dto.applied
      ? { version: dto.applied.version, at: new Date(dto.applied.at) }
      : null,
    frame: dto.frame
      ? { ...dto.frame, capturedAt: new Date(dto.frame.capturedAt) }
      : null,
    agentLastSeenAt: toDate(dto.agentLastSeenAt),
  }
}
