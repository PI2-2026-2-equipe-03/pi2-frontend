import { describe, expect, test } from 'vitest'

import { toReplayDetailView, toReplayView } from '@/lib/api/mappers'
import type { ReplayDetailDto, ReplayDto } from '@/lib/api/replays'

const listDto: ReplayDto = {
  id: 'r1',
  courtId: 'c1',
  downloadUrl: '/media/r1.mp4',
  status: 'disponivel',
  duration: 30,
  sponsors: [],
}

const detailDto: ReplayDetailDto = {
  id: 'r1',
  court: { id: 'c1', name: 'Quadra A' },
  city: 'Fortaleza',
  recordedAt: '2026-11-29T21:00:00.000Z',
  duration: 30,
  videoUrl: '/media/r1.mp4',
  expiresAt: null,
}

// the delete action follows the backend flag; anything but an explicit true
// keeps it hidden, so an old backend never shows a button that ends in 403
describe('canDelete', () => {
  test.each([
    [true, true],
    [false, false],
    [undefined, false],
  ])('list: %s -> %s', (flag, expected) => {
    expect(toReplayView({ ...listDto, canDelete: flag }).canDelete).toBe(
      expected,
    )
  })

  test.each([
    [true, true],
    [false, false],
    [undefined, false],
  ])('detail: %s -> %s', (flag, expected) => {
    expect(
      toReplayDetailView({ ...detailDto, canDelete: flag }).canDelete,
    ).toBe(expected)
  })
})
