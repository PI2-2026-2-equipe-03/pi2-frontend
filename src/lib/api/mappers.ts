import type { ArenaAgentTokenDto, ArenaDto } from '@/lib/api/arenas'
import type { CameraDto } from '@/lib/api/cameras'
import type { PatrocinadorDto } from '@/lib/api/patrocinadores'
import type { QuadraDto } from '@/lib/api/quadras'
import type {
  ReplayDetailDto,
  ReplayDto,
  ReplaySponsorDto,
} from '@/lib/api/replays'
import {
  type Arena,
  type ArenaAgentStatus,
  type Camera,
  type CameraStatus,
  type PatrocinadorView,
  type Quadra,
  REPLAY_DURATION_SECONDS,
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
    quadraIds: dto.courtIds,
  }
}

function mapReplayStatus(status: string): ReplayStatus {
  const normalized = status.trim().toLowerCase()
  if (normalized === 'pendente' || normalized === 'pending') return 'pending'
  if (normalized === 'excluido' || normalized === 'deleted') return 'deleted'
  return 'available'
}

function toIsoDateTime(
  recordingDate?: string,
  recordingTime?: string,
  createdAt?: string,
): string {
  if (createdAt) {
    const parsed = new Date(createdAt)
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString()
  }

  if (!recordingDate) return new Date().toISOString()

  const datePart = String(recordingDate).slice(0, 10)
  const timePart = recordingTime
    ? String(recordingTime).slice(0, 8)
    : '00:00:00'
  const parsed = new Date(`${datePart}T${timePart}`)
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString()
  return parsed.toISOString()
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
    recordedAt: toIsoDateTime(
      dto.recordingDate,
      dto.recordingTime,
      dto.createdAt,
    ),
    duration: dto.duration ?? REPLAY_DURATION_SECONDS,
    // keeping the old `new Date()` default made every replay without a deadline
    // show up as expired
    expiresAt: dto.expiresAt ?? null,
    status: mapReplayStatus(dto.status),
    arquivoUrl: dto.downloadUrl ?? '',
    sponsor: toSponsorView(dto.sponsors),
  }
}

// its own projection on purpose: the detail route is not the list item with
// fewer fields, and sharing toReplayView would invite filling what it lacks
export function toReplayDetailView(dto: ReplayDetailDto): ReplayDetailView {
  return {
    id: dto.id,
    court: { id: dto.court.id, nome: dto.court.name },
    city: dto.city,
    recordedAt: dto.recordedAt,
    duration: dto.duration,
    expiresAt: dto.expiresAt,
    arquivoUrl: dto.videoUrl,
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
