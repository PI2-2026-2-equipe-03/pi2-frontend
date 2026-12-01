import type { UploadContext, UploadImageResponse } from '@/lib/api/uploads'
import { UserFacingError } from '@/lib/errors'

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

export async function uploadImage(
  file: File,
  _context: UploadContext,
): Promise<{ data: UploadImageResponse }> {
  await delay()

  // simulate 413: file too large
  if (isErrorTriggerFile(file, 413)) {
    const error = new UserFacingError(
      'Arquivo muito grande. A imagem precisa ter até 5MB.',
    )
    ;(error as UserFacingError & { status: number }).status = 413
    throw error
  }

  // simulate 415: unsupported format
  if (isErrorTriggerFile(file, 415)) {
    const error = new UserFacingError(
      'Formato não suportado. Use PNG, JPG ou WebP.',
    )
    ;(error as UserFacingError & { status: number }).status = 415
    throw error
  }

  // simulate 503: storage unavailable
  if (isErrorTriggerFile(file, 503)) {
    const error = new UserFacingError(
      'Armazenamento de imagens não configurado.',
    )
    ;(error as UserFacingError & { status: number }).status = 503
    throw error
  }

  // client-side validation (mirrors server)
  if (file.size > MAX_FILE_SIZE) {
    const error = new UserFacingError(
      'Arquivo muito grande. A imagem precisa ter até 5MB.',
    )
    ;(error as UserFacingError & { status: number }).status = 413
    throw error
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    const error = new UserFacingError(
      'Formato não suportado. Use PNG, JPG ou WebP.',
    )
    ;(error as UserFacingError & { status: number }).status = 415
    throw error
  }

  // success: return a blob URL that simulates the real backend response
  const objectUrl = URL.createObjectURL(file)

  return {
    data: {
      url: objectUrl,
      key: `images/test/${Date.now()}-${file.name}.webp`,
      contentType: 'image/webp' as const,
      size: file.size,
    },
  }
}
