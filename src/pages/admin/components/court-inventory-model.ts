import type { Arena, Camera, CameraStatus, Quadra } from '@/lib/types'

// pure model of the courts screen: joins, metrics, filters and grouping. it
// lives apart from the components so the rules can be tested without a DOM.

export type CourtEntry = {
  quadra: Quadra
  // null while the arenas have not answered (or failed): the court still shows
  arena: Arena | null
  // a court has 0..N cameras (quadra 1:N camera); sorted by identifier
  cameras: Camera[]
}

export type AvailabilityFilter = 'todas' | 'disponivel' | 'indisponivel'
export type CameraFilter = 'todas' | CameraStatus | 'sem-camera'

export type CourtFilters = {
  query: string
  availability: AvailabilityFilter
  camera: CameraFilter
}

export const EMPTY_FILTERS: CourtFilters = {
  query: '',
  availability: 'todas',
  camera: 'todas',
}

export type ArenaGroup = {
  // grouping key: the arena id, or the court's own arenaId when the join failed
  key: string
  arena: Arena | null
  entries: CourtEntry[]
}

const collator = new Intl.Collator('pt-BR', {
  numeric: true,
  sensitivity: 'base',
})

export function buildEntries(
  quadras: readonly Quadra[],
  arenas: readonly Arena[],
  cameras: readonly Camera[],
): CourtEntry[] {
  const arenaById = new Map(arenas.map((arena) => [arena.id, arena]))
  const camerasByQuadra = new Map<string, Camera[]>()
  for (const camera of cameras) {
    const list = camerasByQuadra.get(camera.quadraId)
    if (list) list.push(camera)
    else camerasByQuadra.set(camera.quadraId, [camera])
  }

  return quadras.map((quadra) => ({
    quadra,
    arena: arenaById.get(quadra.arenaId) ?? null,
    cameras: (camerasByQuadra.get(quadra.id) ?? [])
      .slice()
      .sort((a, b) => collator.compare(a.identificador, b.identificador)),
  }))
}

// the seed repeats court names across arenas ("Quadra 01" everywhere), so any
// label that names a court for confirmation must carry the arena too
export function quadraLabel(entry: Pick<CourtEntry, 'quadra' | 'arena'>) {
  return entry.arena
    ? `${entry.quadra.nome} (${entry.arena.nome})`
    : entry.quadra.nome
}

// one sentence for a court's cameras: how many, and in which state
export function cameraSummary(cameras: readonly Camera[]): string {
  if (cameras.length === 0) return 'Sem câmera vinculada'
  const count = (status: CameraStatus) =>
    cameras.filter((camera) => camera.status === status).length
  const parts = [
    [count('ativa'), (n: number) => (n === 1 ? 'ativa' : 'ativas')],
    [count('inativa'), (n: number) => (n === 1 ? 'inativa' : 'inativas')],
    [count('manutencao'), () => 'em manutenção'],
  ] as const
  const detail = parts
    .filter(([n]) => n > 0)
    .map(([n, label]) => `${n} ${label(n)}`)
    .join(', ')
  const total = `${cameras.length} ${cameras.length === 1 ? 'câmera' : 'câmeras'}`
  return `${total}: ${detail}`
}

export type CourtOverview = {
  courts: number
  activeCameras: number
  maintenanceCameras: number
  unavailableCourts: number
}

// derived from the loaded set, never from a separate request. "active" is the
// registered status: it says nothing about the camera actually transmitting
export function courtOverview(entries: readonly CourtEntry[]): CourtOverview {
  let activeCameras = 0
  let maintenanceCameras = 0
  let unavailableCourts = 0
  for (const entry of entries) {
    if (!entry.quadra.disponivel) unavailableCourts += 1
    for (const camera of entry.cameras) {
      if (camera.status === 'ativa') activeCameras += 1
      if (camera.status === 'manutencao') maintenanceCameras += 1
    }
  }
  return {
    courts: entries.length,
    activeCameras,
    maintenanceCameras,
    unavailableCourts,
  }
}

// lowercase and strip accents, so "manutencao" finds "Manutenção" and
// "belem" finds "Belém"
export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

function matchesQuery(entry: CourtEntry, query: string): boolean {
  if (!query) return true
  const haystack = [
    entry.quadra.nome,
    entry.arena?.nome ?? '',
    ...entry.cameras.map((camera) => camera.identificador),
  ]
  return haystack.some((text) => normalizeSearch(text).includes(query))
}

function matchesAvailability(
  entry: CourtEntry,
  availability: AvailabilityFilter,
): boolean {
  if (availability === 'todas') return true
  return availability === 'disponivel'
    ? entry.quadra.disponivel
    : !entry.quadra.disponivel
}

// the camera filter keeps a court when ANY of its cameras has the status
function matchesCamera(entry: CourtEntry, camera: CameraFilter): boolean {
  if (camera === 'todas') return true
  if (camera === 'sem-camera') return entry.cameras.length === 0
  return entry.cameras.some((item) => item.status === camera)
}

export function filterEntries(
  entries: readonly CourtEntry[],
  filters: CourtFilters,
): CourtEntry[] {
  const query = normalizeSearch(filters.query)
  return entries.filter(
    (entry) =>
      matchesQuery(entry, query) &&
      matchesAvailability(entry, filters.availability) &&
      matchesCamera(entry, filters.camera),
  )
}

export function hasActiveFilters(filters: CourtFilters): boolean {
  return (
    filters.query.trim() !== '' ||
    filters.availability !== 'todas' ||
    filters.camera !== 'todas'
  )
}

// groups by arena id (never by name: two arenas may share one), arenas sorted
// by name and courts inside each by name, numerically ("Quadra 2" < "Quadra 10")
export function groupByArena(entries: readonly CourtEntry[]): ArenaGroup[] {
  const groups = new Map<string, ArenaGroup>()
  for (const entry of entries) {
    const key = entry.arena?.id ?? entry.quadra.arenaId
    const group = groups.get(key)
    if (group) group.entries.push(entry)
    else groups.set(key, { key, arena: entry.arena, entries: [entry] })
  }
  const sorted = [...groups.values()].sort((a, b) =>
    collator.compare(a.arena?.nome ?? '￿', b.arena?.nome ?? '￿'),
  )
  for (const group of sorted) {
    group.entries.sort((a, b) => collator.compare(a.quadra.nome, b.quadra.nome))
  }
  return sorted
}
