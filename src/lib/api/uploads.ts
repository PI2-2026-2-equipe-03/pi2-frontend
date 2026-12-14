import { env } from '@/env'
import * as mocks from '@/lib/api/mocks/uploads'
import { customInstance } from '@/lib/api/mutator/axios-instance'

export type UploadContext = 'arena' | 'court' | 'frame' | 'sponsor' | 'avatar'

export type UploadImageResponse = {
  url: string
  key: string
  contentType: 'image/webp'
  size: number
}

export function uploadImage(file: File, context: UploadContext) {
  if (env.VITE_USE_MOCKS) return mocks.uploadImage(file, context)

  const formData = new FormData()
  formData.append('file', file)

  return customInstance<{ data: UploadImageResponse }>({
    url: '/uploads',
    method: 'POST',
    params: { context },
    data: formData,
  })
}
