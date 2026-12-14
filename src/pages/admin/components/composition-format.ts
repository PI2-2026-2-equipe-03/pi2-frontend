import type { Crop, Size } from '@/lib/composition-geometry'
import type { CompositionView } from '@/lib/types'

// size of the drawn court when the camera has no frame yet
export const FALLBACK_FRAME: Size = { width: 1920, height: 1080 }
const AGENT_POLL_MINUTES = 10
const CONTACT_FRESH_MINUTES = 15

const timeOnly = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
})
const dayAndTime = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

export const formatTime = (date: Date) => timeOnly.format(date)

// "12/12 às 18:04"
export function formatDayAndTime(date: Date) {
  const [day, time] = dayAndTime.format(date).split(', ')
  return `${day} às ${time ?? ''}`.trim()
}

export function formatAgo(date: Date, now = new Date()) {
  const minutes = Math.max(
    0,
    Math.round((now.getTime() - date.getTime()) / 60_000),
  )
  if (minutes < 1) return 'agora'
  if (minutes < 60) return `há ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `há ${hours} h`
  return `há ${Math.floor(hours / 24)} d`
}

export type AgentStatus = {
  tone: 'neutral' | 'success' | 'warning'
  text: string
}

// applied x version x agentLastSeenAt, in the order of the spec's table
export function describeAgentStatus(
  view: Pick<
    CompositionView,
    'inherited' | 'version' | 'applied' | 'agentLastSeenAt'
  >,
  now = new Date(),
): AgentStatus {
  if (view.inherited) {
    return { tone: 'neutral', text: 'Usando o padrão do agente' }
  }
  if (view.applied && view.applied.version === view.version) {
    return {
      tone: 'success',
      text: `Aplicado pelo agente às ${formatTime(view.applied.at)}`,
    }
  }
  const seen = view.agentLastSeenAt
  if (!seen) {
    return { tone: 'warning', text: 'O agente desta arena nunca se conectou' }
  }
  const minutes = (now.getTime() - seen.getTime()) / 60_000
  if (minutes < CONTACT_FRESH_MINUTES) {
    return {
      tone: 'warning',
      text: `Aguardando o agente: ele lê a configuração a cada ${AGENT_POLL_MINUTES} min (último contato ${formatAgo(seen, now)})`,
    }
  }
  return {
    tone: 'warning',
    text: `Agente sem contato desde ${formatDayAndTime(seen)}: a composição vale quando ele voltar`,
  }
}

const percent = (n: number) => Math.round(n * 100)
const decimal = (n: number) =>
  n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })

export function describeCrop(crop: Crop) {
  return `centro em ${percent(crop.x)}%, ${percent(crop.y)}%; zoom ${decimal(crop.zoom)}×`
}
