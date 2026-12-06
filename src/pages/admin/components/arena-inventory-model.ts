import type { Arena } from '@/lib/types'

import type { AgentInfo } from './arena-agent-status'

export type ArenaEntry = {
  arena: Arena
  agentInfo: AgentInfo
}

export type CityGroup = {
  city: string
  entries: ArenaEntry[]
}

// the page comes sorted by name from the server; grouping by city keeps that
// order inside each group and orders the groups alphabetically
export function groupByCity(entries: readonly ArenaEntry[]): CityGroup[] {
  const groups = new Map<string, ArenaEntry[]>()
  for (const entry of entries) {
    const key = entry.arena.cidade || 'Cidade não informada'
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
    .map(([city, items]) => ({ city, entries: items }))
}
