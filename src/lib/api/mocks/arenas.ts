import type {
  ArenaDto,
  ListArenasParams,
  ListArenasResponse,
} from '@/lib/api/arenas'
import { paginateInMemory } from '@/lib/api/pagination'
import { ARENAS } from '@/lib/mocks'

const MOCK_DELAY_MS = 400

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

// same semantics as the route: ILIKE contains, `q` only looks at the name
export async function listArenas({
  page,
  limit,
  cidade,
  q,
}: ListArenasParams): Promise<ListArenasResponse> {
  await delay()
  const cityTerm = cidade ? normalize(cidade.trim()) : ''
  const nameTerm = q ? normalize(q.trim()) : ''
  const rows: ArenaDto[] = ARENAS.filter(
    (arena) =>
      (!cityTerm || normalize(arena.cidade).includes(cityTerm)) &&
      (!nameTerm || normalize(arena.nome).includes(nameTerm)),
  ).map((arena) => ({ ...arena }))
  return paginateInMemory(rows, { page, limit })
}
