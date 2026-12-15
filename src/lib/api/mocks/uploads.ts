import type { UploadContext, UploadImageResponse } from '@/lib/api/uploads'
import {
  UPLOAD_TOO_LARGE_MESSAGE,
  UPLOAD_UNSUPPORTED_MESSAGE,
} from '@/lib/errors'

const MOCK_DELAY_MS = 400
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp']

function delay() {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
}

function isErrorTriggerFile(file: File, status: number): boolean {
  const name = file.name.toLowerCase()
  switch (status) {
    case 413:
      return name.includes('413') || name.includes('large')
    case 415:
      return (
        name.includes('415') || name.includes('invalid') || name.includes('txt')
      )
    case 503:
      return name.includes('503') || name.includes('unavailable')
    default:
      return false
  }
}

function createMockAxiosError(status: number, message: string) {
  // mimics the shape Axios produces: error.response.status, error.response.data
  const error = new Error(message) as Error & {
    response: { status: number; data: { error: { message: string } } }
    isAxiosError: true
    config: { url: string }
  }
  error.isAxiosError = true
  error.config = { url: '/api/uploads' }
  error.response = {
    status,
    data: { error: { message } },
  }
  return error
}

// url de prévia por key, para o mock do PUT /cameras/:id/frame mostrar a imagem enviada
const previewUrlByKey = new Map<string, string>()

export function getMockUploadUrl(key: string): string | undefined {
  return previewUrlByKey.get(key)
}

export async function uploadImage(
  file: File,
  context: UploadContext,
): Promise<{ data: UploadImageResponse }> {
  await delay()

  // simulate 413: file too large
  if (isErrorTriggerFile(file, 413)) {
    throw createMockAxiosError(413, UPLOAD_TOO_LARGE_MESSAGE)
  }

  // simulate 415: unsupported format
  if (isErrorTriggerFile(file, 415)) {
    throw createMockAxiosError(415, UPLOAD_UNSUPPORTED_MESSAGE)
  }

  // simulate 503: storage unavailable
  if (isErrorTriggerFile(file, 503)) {
    throw createMockAxiosError(503, 'Armazenamento de imagens não configurado.')
  }

  // safety net for direct api calls; the component's validateFile answers first
  if (file.size > MAX_FILE_SIZE) {
    throw createMockAxiosError(413, UPLOAD_TOO_LARGE_MESSAGE)
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    throw createMockAxiosError(415, UPLOAD_UNSUPPORTED_MESSAGE)
  }

  // success: return a blob URL that simulates the real backend response
  const objectUrl = URL.createObjectURL(file)

  const key =
    context === 'frame'
      ? `images/frames/${crypto.randomUUID()}.webp`
      : `images/test/${Date.now()}-${file.name}.webp`
  previewUrlByKey.set(key, objectUrl)

  return {
    data: {
      url: objectUrl,
      key,
      contentType: 'image/webp' as const,
      size: file.size,
    },
  }
}
