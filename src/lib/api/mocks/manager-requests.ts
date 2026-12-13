import type {
  ListManagerRequestsParams,
  ManagerRequestListItem,
  ManagerRequestResponse,
  ReviewManagerRequestBody,
  ReviewManagerRequestResponse,
} from '@/lib/api/manager-requests'
import { UserFacingError } from '@/lib/errors'

const MOCK_DELAY_MS = 400

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

let hasPendingRequest = false

// espelha o índice único do banco: uma solicitação pendente por usuário
export async function createManagerRequest(): Promise<ManagerRequestResponse> {
  await delay()
  if (hasPendingRequest) {
    throw new UserFacingError('Você já possui uma solicitação pendente')
  }
  hasPendingRequest = true
  return {
    id: 1,
    userId: 'mock-user',
    status: 'PENDING',
    message: 'Solicitação enviada. Aguarde a análise dos administradores.',
  }
}

// mock data: at least one of each status, and id 5 returns 409 on second review
const MOCK_REQUESTS: ManagerRequestListItem[] = [
  {
    id: 1,
    user: { id: 'usr-001', name: 'João Silva', email: 'joao@example.com' },
    cpf: '12345678901',
    cnpj: '12345678000190',
    companyName: 'Arena Esportes LTDA',
    courtQuantity: 4,
    address: {
      street: 'Rua das Quadras',
      neighborhood: 'Centro',
      zipCode: '01234567',
      city: 'São Paulo',
      state: 'SP',
    },
    status: 'PENDING',
    createdAt: '2026-11-28T10:30:00Z',
    reviewedAt: null,
    reviewedBy: null,
  },
  {
    id: 2,
    user: { id: 'usr-002', name: 'Maria Santos', email: 'maria@example.com' },
    cpf: '98765432109',
    cnpj: null,
    companyName: 'Quadras da Maria',
    courtQuantity: 2,
    address: {
      street: 'Av. Brasil',
      neighborhood: 'Jardim América',
      zipCode: '87654321',
      city: 'Rio de Janeiro',
      state: 'RJ',
    },
    status: 'PENDING',
    createdAt: '2026-11-29T14:15:00Z',
    reviewedAt: null,
    reviewedBy: null,
  },
  {
    id: 3,
    user: {
      id: 'usr-003',
      name: 'Carlos Oliveira',
      email: 'carlos@example.com',
    },
    cpf: '11122233344',
    cnpj: '99988877000166',
    companyName: 'Complexo Esportivo Carlos',
    courtQuantity: 6,
    address: {
      street: 'Rua do Esporte',
      neighborhood: 'Vila Olímpia',
      zipCode: '11223344',
      city: 'Belo Horizonte',
      state: 'MG',
    },
    status: 'APPROVED',
    createdAt: '2026-11-25T09:00:00Z',
    reviewedAt: '2026-11-26T11:30:00Z',
    reviewedBy: 'adm-001',
  },
  {
    id: 4,
    user: { id: 'usr-004', name: 'Ana Costa', email: 'ana@example.com' },
    cpf: '55566677788',
    cnpj: null,
    companyName: 'Arena da Ana',
    courtQuantity: 3,
    address: {
      street: 'Av. Central',
      neighborhood: 'Downtown',
      zipCode: '55443322',
      city: 'Curitiba',
      state: 'PR',
    },
    status: 'REJECTED',
    createdAt: '2026-11-20T16:45:00Z',
    reviewedAt: '2026-11-21T10:00:00Z',
    reviewedBy: 'adm-001',
  },
  // id 5: PENDING but returns 409 on second review attempt
  {
    id: 5,
    user: { id: 'usr-005', name: 'Pedro Lima', email: 'pedro@example.com' },
    cpf: '44455566677',
    cnpj: null,
    companyName: 'Arena do Pedro',
    courtQuantity: 2,
    address: {
      street: 'Rua do Pedro',
      neighborhood: 'Bairro Novo',
      zipCode: '44455566',
      city: 'Salvador',
      state: 'BA',
    },
    status: 'PENDING',
    createdAt: '2026-11-30T09:00:00Z',
    reviewedAt: null,
    reviewedBy: null,
  },
  // id 999: already analyzed, will return 409 on PATCH
  {
    id: 999,
    user: {
      id: 'usr-999',
      name: 'Teste Conflito',
      email: 'conflito@example.com',
    },
    cpf: '99988877766',
    cnpj: null,
    companyName: 'Arena Conflito',
    courtQuantity: 1,
    address: {
      street: 'Rua do Conflito',
      neighborhood: 'Bairro Teste',
      zipCode: '99999000',
      city: 'Teste',
      state: 'TS',
    },
    status: 'APPROVED',
    createdAt: '2026-11-15T08:00:00Z',
    reviewedAt: '2026-11-15T10:00:00Z',
    reviewedBy: 'adm-002',
  },
]

// track if id 5 has been reviewed to simulate 409 on second attempt
let request5Reviewed = false

export async function listManagerRequests(
  params: ListManagerRequestsParams = {},
): Promise<{ data: ManagerRequestListItem[] }> {
  await delay()
  let filtered = [...MOCK_REQUESTS]
  if (params.status) {
    filtered = filtered.filter((r) => r.status === params.status)
  }
  // sort by createdAt DESC, id DESC (as per backend)
  filtered.sort((a, b) => {
    const dateCompare = b.createdAt.localeCompare(a.createdAt)
    if (dateCompare !== 0) return dateCompare
    return b.id - a.id
  })
  return { data: filtered }
}

export async function reviewManagerRequest(
  id: number,
  body: ReviewManagerRequestBody,
): Promise<ReviewManagerRequestResponse> {
  await delay()
  // id 999 simulates a request that was already analyzed by another admin
  if (id === 999) {
    throw new UserFacingError('Esta solicitação já foi analisada')
  }
  // id 5 returns 409 on second review attempt
  if (id === 5 && request5Reviewed) {
    throw new UserFacingError('Esta solicitação já foi analisada')
  }
  const request = MOCK_REQUESTS.find((r) => r.id === id)
  if (!request) {
    throw new UserFacingError('Solicitação não encontrada')
  }
  // simulate the backend behavior: update status
  request.status = body.status
  request.reviewedAt = new Date().toISOString()
  request.reviewedBy = 'adm-mock'
  if (id === 5) request5Reviewed = true
  return {
    id: request.id,
    userId: request.user.id,
    status: body.status,
    message:
      body.status === 'APPROVED'
        ? 'Solicitação aprovada com sucesso'
        : 'Solicitação rejeitada',
  }
}
