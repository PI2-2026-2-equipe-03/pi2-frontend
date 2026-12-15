import type {
  CameraCompositionDto,
  SaveCompositionBody,
  SetCameraFrameBody,
} from '@/lib/api/camera-composition'
import { getMockUploadUrl } from '@/lib/api/mocks/uploads'
import { CAMERAS } from '@/lib/mocks'

const MOCK_DELAY_MS = 400
const MINUTE = 60_000

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

// same shape axios produces, so getApiErrorMessage and the 409 branch read it
function mockAxiosError(status: number, message: string, code?: string) {
  const error = new Error(message) as Error & {
    response: {
      status: number
      data: { error: { message: string; code?: string } }
    }
    isAxiosError: true
    config: { url: string }
  }
  error.isAxiosError = true
  error.config = { url: '/api/cameras/composition' }
  error.response = { status, data: { error: { message, code } } }
  return error
}

// synthetic 1920x1080 court seen from above, so the crop has something to show
const FRAME_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080"><rect width="1920" height="1080" fill="#2f5d3a"/><rect x="120" y="90" width="1680" height="900" fill="#3f7a4a" stroke="#f4f1e8" stroke-width="8"/><line x1="960" y1="90" x2="960" y2="990" stroke="#f4f1e8" stroke-width="8"/><circle cx="960" cy="540" r="140" fill="none" stroke="#f4f1e8" stroke-width="8"/><rect x="120" y="340" width="260" height="400" fill="none" stroke="#f4f1e8" stroke-width="8"/><rect x="1540" y="340" width="260" height="400" fill="none" stroke="#f4f1e8" stroke-width="8"/><circle cx="520" cy="420" r="26" fill="#f2c111"/><circle cx="1180" cy="660" r="26" fill="#103a9e"/><circle cx="1420" cy="380" r="26" fill="#103a9e"/></svg>`
const FRAME_URL = `data:image/svg+xml;utf8,${encodeURIComponent(FRAME_SVG)}`

const ago = (minutes: number) =>
  new Date(Date.now() - minutes * MINUTE).toISOString()

const INHERITED = {
  inherited: true,
  aspectRatio: '9:16',
  crop: { x: 0.5, y: 0.5, zoom: 1 },
  videoPosition: 'center',
  background: 'ondas',
  version: null,
  updatedAt: null,
  updatedBy: null,
  applied: null,
} as const

// scenarios by camera id (CAMERAS in lib/mocks.ts):
// 501 herdada · 502 versão aplicada · 503 aguardando o agente ·
// 504 sem frame e agente nunca visto · 505 frame antigo e agente sem contato ·
// 506 conflito (o primeiro salvar volta 409) · 507 igual à 501 ·
// 508 GET 503 (storage); outro id: 404
function seed(): Record<string, CameraCompositionDto> {
  const frame = (minutes: number): CameraCompositionDto['frame'] => ({
    url: FRAME_URL,
    source: 'agent',
    width: 1920,
    height: 1080,
    capturedAt: ago(minutes),
  })
  const base = (cameraId: string): CameraCompositionDto => ({
    cameraId,
    ...INHERITED,
    crop: { ...INHERITED.crop },
    frame: frame(7),
    agentLastSeenAt: ago(3),
  })
  const custom = (cameraId: string): CameraCompositionDto => ({
    ...base(cameraId),
    inherited: false,
    aspectRatio: '4:5',
    crop: { x: 0.42, y: 0.55, zoom: 1.25 },
    videoPosition: 'high',
    background: 'quadra',
    version: 3,
    updatedAt: ago(40),
    updatedBy: { id: '1', name: 'Administrador' },
  })
  return {
    '501': base('501'),
    '502': {
      ...custom('502'),
      applied: { version: 3, at: ago(25) },
    },
    '503': { ...custom('503'), applied: { version: 2, at: ago(180) } },
    '504': { ...base('504'), frame: null, agentLastSeenAt: null },
    '505': {
      ...custom('505'),
      applied: { version: 3, at: ago(26 * 60) },
      frame: frame(26 * 60),
      agentLastSeenAt: ago(26 * 60),
    },
    '506': { ...custom('506'), applied: null },
    '507': base('507'),
  }
}

let rows = seed()
let conflictPending = true

function find(cameraId: string): CameraCompositionDto {
  if (cameraId === '508') {
    throw mockAxiosError(503, 'Armazenamento de imagens não configurado.')
  }
  const row = rows[cameraId]
  if (!row) {
    const exists = CAMERAS.some((c) => c.id === cameraId)
    throw mockAxiosError(
      404,
      exists ? 'Composição indisponível' : 'Câmera não encontrada',
      'NOT_FOUND',
    )
  }
  return row
}

const copy = (row: CameraCompositionDto): CameraCompositionDto => ({
  ...row,
  crop: { ...row.crop },
})

export async function getComposition(
  cameraId: string,
): Promise<{ data: CameraCompositionDto }> {
  await delay()
  return { data: copy(find(cameraId)) }
}

export async function saveComposition(
  cameraId: string,
  body: SaveCompositionBody,
): Promise<{ data: CameraCompositionDto }> {
  await delay()
  const current = find(cameraId)

  // simulates another admin saving first: bump the version once, then fail
  if (cameraId === '506' && conflictPending) {
    conflictPending = false
    rows[cameraId] = {
      ...current,
      version: (current.version ?? 0) + 1,
      updatedAt: new Date().toISOString(),
      updatedBy: { id: '2', name: 'Outra Pessoa' },
    }
    throw mockAxiosError(
      409,
      'A composição foi alterada por outra pessoa. Recarregue antes de salvar',
      'VERSION_CONFLICT',
    )
  }
  if (body.expectedVersion !== current.version) {
    throw mockAxiosError(
      409,
      'A composição foi alterada por outra pessoa. Recarregue antes de salvar',
      'VERSION_CONFLICT',
    )
  }

  const saved: CameraCompositionDto = {
    ...current,
    inherited: false,
    aspectRatio: body.aspectRatio,
    crop: { ...body.crop },
    videoPosition: body.videoPosition,
    background: body.background,
    version: (current.version ?? 0) + 1,
    updatedAt: new Date().toISOString(),
    updatedBy: { id: '1', name: 'Administrador' },
  }
  rows[cameraId] = saved
  return { data: copy(saved) }
}

export async function resetComposition(
  cameraId: string,
): Promise<{ message: string }> {
  await delay()
  const current = find(cameraId)
  rows[cameraId] = {
    ...current,
    ...INHERITED,
    crop: { ...INHERITED.crop },
  }
  return { message: 'ok' }
}

export async function setCameraFrame(
  cameraId: string,
  body: SetCameraFrameBody,
): Promise<{ data: CameraCompositionDto }> {
  await delay()
  const current = find(cameraId)
  const updated: CameraCompositionDto = {
    ...current,
    frame: {
      url: getMockUploadUrl(body.imageKey) ?? FRAME_URL,
      source: 'manual',
      width: body.width,
      height: body.height,
      capturedAt: new Date().toISOString(),
    },
  }
  rows[cameraId] = updated
  return { data: copy(updated) }
}

// test hook: puts every scenario back as seeded
export function resetCompositionMocks() {
  rows = seed()
  conflictPending = true
}
