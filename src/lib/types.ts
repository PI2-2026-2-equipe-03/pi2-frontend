// tipos alinhados ao MER do projeto (ver docs/design-de-sistema/)

import type {
  AspectRatio,
  Background,
  Crop,
  VideoPosition,
} from '@/lib/composition-geometry'

// o backend emite UUID em toda entidade
export type Id = string

// códigos da tabela perfil, os mesmos que o backend usa para autorizar
export type UserRole = 'ADM' | 'CLI' | 'USR'

export type Arena = {
  id: Id
  // ARENA-XXXX: o identificador que o agente de gravação usa
  codigo: string
  clienteId: Id
  nome: string
  cidade: string
  endereco: string
  // nullable de propósito: o backend ainda não expõe upload e responde null.
  // quem renderiza decide o placeholder
  fotoUrl: string | null
}

// agente de gravação ativo da arena; o token em si nunca volta do backend
export type ArenaAgent = {
  id: Id
  createdAt: string
  lastContactAt: string | null
}

export type ArenaAgentStatus = {
  id: Id
  codigo: string
  nome: string
  cidade: string
  // null = arena sem token ativo
  agent: ArenaAgent | null
}

export type Quadra = {
  id: Id
  arenaId: Id
  nome: string
  disponivel: boolean
  fotoUrl: string | null
}

export type CameraStatus = 'ativa' | 'inativa' | 'manutencao'

export type Camera = {
  id: Id
  quadraId: Id
  identificador: string
  status: CameraStatus
}

export type ReplayStatus = 'pending' | 'available' | 'deleted'

// entidade crua do replay (reflete a linha da tabela)
export type Replay = {
  id: Id
  courtId: Id
  arquivoUrl: string
  dataGeracao: string
  horaGeracao: string
  status: ReplayStatus
  criadoEm: string
  expiraEm: string
}

export type Patrocinador = {
  id: Id
  nome: string
  fotoUrl: string
  duracao: number
  valor: number
}

// view-model da gestão: o patrocinador já com as quadras em que aparece.
// fotoUrl nullable porque a coluna foto_url aceita null no banco.
export type PatrocinadorView = Omit<Patrocinador, 'fotoUrl'> & {
  fotoUrl: string | null
  // 0 < escala <= 1: logo size relative to its cell on the replay
  escala: number
  quadraIds: Id[]
}

export type QuadraPatrocinador = {
  quadraId: Id
  patrocinadorId: Id
}

// RF-05: cada replay tem exatamente 30 segundos
export const REPLAY_DURATION_SECONDS = 30 as const

// view-model consumido pela UI, já carrega os joins necessários
export type ReplayView = {
  id: Id
  court: { id: Id; nome: string }
  // sem fotoUrl: a capa de um replay é a miniatura (thumbnailUrl) ou, na falta
  // dela, um frame do vídeo, nunca a foto da arena.
  // no id: GET /replays never returns the arena id (B-16) and no screen needs
  // it. keeping the field invited filling it with the court id by mistake.
  arena: { nome: string }
  city: string
  recordedAt: string
  // comes from the api; null when the backend has no duration metadata.
  // REPLAY_DURATION_SECONDS is only the RF-05 fallback for legacy data.
  duration: number | null
  // null means the api sent no deadline, which is not the same as expired
  expiresAt: string | null
  status: ReplayStatus
  arquivoUrl: string
  // '' quando não há miniatura
  thumbnailUrl: string
  sponsor?: { id: Id; nome: string; fotoUrl: string }
  // whether the logged user may delete this replay (decided by the backend)
  canDelete: boolean
}

// what GET /replays/:id returns, nothing more: the route projects neither the
// arena nor a status (it only answers for available, unexpired replays)
export type ReplayDetailView = {
  id: Id
  court: { id: Id; nome: string }
  city: string
  recordedAt: string
  duration: number | null
  expiresAt: string | null
  arquivoUrl: string
  thumbnailUrl: string
  canDelete: boolean
}

// camera composition as the editor consumes it: dates are Date, the rest is
// the DTO as it comes (videoPosition stays 'center' | 'high')
export type CompositionView = {
  cameraId: Id
  inherited: boolean
  aspectRatio: AspectRatio
  crop: Crop
  videoPosition: VideoPosition
  background: Background
  version: number | null
  updatedAt: Date | null
  updatedBy: { id: Id; name: string } | null
  applied: { version: number; at: Date } | null
  frame: {
    url: string
    source: 'agent' | 'manual'
    width: number
    height: number
    capturedAt: Date
  } | null
  agentLastSeenAt: Date | null
}

export type RecordingLog = {
  id: Id
  idCamera: Id | null
  idReplay: Id | null
  origem: 'botoeira' | 'api'
  resultado: 'sucesso' | 'falha'
  erroMensagem: string | null
  criadoEm: string
}

export type PatrocinadorByCourt = {
  id: Id
  nome: string
  fotoUrl: string | null
  duracao: number
  valor: number
  quadraIds: Id[]
}
