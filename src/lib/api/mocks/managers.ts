import type {
  ListManagersParams,
  ListManagersResponse,
  ManagerDto,
} from '@/lib/api/managers'
import { paginateInMemory } from '@/lib/api/pagination'
import { getMockSession } from '@/lib/auth/session'
import { UserFacingError } from '@/lib/errors'

const MOCK_DELAY_MS = 400

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

// managers from the seed (gestor_arena.id_usuario)
const MANAGERS: ManagerDto[] = [
  { id: '101', name: 'Gestor Um', email: 'g1@tagravado.test' },
  { id: '102', name: 'Gestor Dois', email: 'g2@tagravado.test' },
  { id: '103', name: 'Gestor Três', email: 'g3@tagravado.test' },
]

export async function listManagers(
  params: ListManagersParams,
): Promise<ListManagersResponse> {
  await delay()
  const session = getMockSession()
  if (!session) throw new UserFacingError('Não autenticado')
  if (session.role !== 'ADM')
    throw new UserFacingError('Apenas administradores podem listar gestores')
  const { page, limit } = params

  let rows = [...MANAGERS]
  if (params.q?.trim()) {
    const q = params.q.trim().toLowerCase()
    rows = rows.filter(
      (m) =>
        m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q),
    )
  }
  return paginateInMemory(rows, { page, limit })
}
