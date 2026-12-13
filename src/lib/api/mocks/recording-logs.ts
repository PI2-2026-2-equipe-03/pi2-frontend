import { paginateInMemory } from '@/lib/api/pagination'
import type {
  ListRecordingLogsParams,
  ListRecordingLogsResponse,
  RecordingLogDto,
} from '@/lib/api/recording-logs'
import { getMockSession } from '@/lib/auth/session'
import { UserFacingError } from '@/lib/errors'

const MOCK_DELAY_MS = 400

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

const RECORDING_LOGS: RecordingLogDto[] = [
  {
    id: '1',
    idCamera: 'cam-1',
    idReplay: 'rep-1',
    origem: 'botoeira',
    resultado: 'sucesso',
    erroMensagem: null,
    criadoEm: new Date('2024-01-15T10:30:00-03:00').toISOString(),
  },
  {
    id: '2',
    idCamera: 'cam-1',
    idReplay: 'rep-2',
    origem: 'api',
    resultado: 'falha',
    erroMensagem: 'Erro de conexão com a câmera',
    criadoEm: new Date('2024-01-15T11:00:00-03:00').toISOString(),
  },
  {
    id: '3',
    idCamera: 'cam-2',
    idReplay: 'rep-3',
    origem: 'botoeira',
    resultado: 'sucesso',
    erroMensagem: null,
    criadoEm: new Date('2024-01-15T14:15:00-03:00').toISOString(),
  },
  {
    id: '4',
    idCamera: 'cam-2',
    idReplay: null,
    origem: 'api',
    resultado: 'falha',
    erroMensagem: 'Timeout na gravação',
    criadoEm: new Date('2024-01-15T15:00:00-03:00').toISOString(),
  },
]

export async function listRecordingLogs(
  _courtId: string,
  params: ListRecordingLogsParams,
): Promise<ListRecordingLogsResponse> {
  await delay()
  const session = getMockSession()
  if (!session) throw new UserFacingError('Não autenticado')
  if (session.role === 'USR')
    throw new UserFacingError(
      'Seu perfil não tem permissão para acessar este recurso',
    )

  // simplified: mock mode does not model arena ownership, ADM and CLI see all

  let rows = [...RECORDING_LOGS]
  if (params.resultado) {
    rows = rows.filter((l) => l.resultado === params.resultado)
  }
  const { page, limit } = params
  return paginateInMemory(rows, { page, limit })
}
