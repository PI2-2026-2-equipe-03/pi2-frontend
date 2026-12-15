import { describe, expect, test } from 'vitest'

import { setCameraFrame } from '@/lib/api/mocks/camera-composition'
import { uploadImage } from '@/lib/api/mocks/uploads'

const FRAME_KEY = /^images\/frames\/[0-9a-f-]{36}\.webp$/

function pngFile() {
  return new File(['x'], 'quadra.png', { type: 'image/png' })
}

describe('upload de frame (mock)', () => {
  test('context=frame devolve a key images/frames/<uuid>.webp', async () => {
    const { data } = await uploadImage(pngFile(), 'frame')
    expect(data.key).toMatch(FRAME_KEY)
  })

  test('outros contextos não usam o prefixo de frames', async () => {
    const { data } = await uploadImage(pngFile(), 'arena')
    expect(data.key).not.toMatch(FRAME_KEY)
  })
})

describe('setCameraFrame (mock)', () => {
  test('aceita imageKey e mostra a imagem enviada como frame manual', async () => {
    const upload = await uploadImage(pngFile(), 'frame')
    const { data } = await setCameraFrame('501', {
      imageKey: upload.data.key,
      width: 1280,
      height: 720,
    })
    expect(data.frame).toMatchObject({
      url: upload.data.url,
      source: 'manual',
      width: 1280,
      height: 720,
    })
  })
})
