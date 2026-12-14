import { describe, expect, it } from 'vitest'

import {
  ASPECT_RATIOS,
  clampCrop,
  cropRect,
  logoSlots,
  videoRect,
} from '@/lib/composition-geometry'

const HD = { width: 1920, height: 1080 }

describe('cropRect', () => {
  it('9:16 zoom 1 centered is the full-height strip', () => {
    expect(cropRect(HD, '9:16', { x: 0.5, y: 0.5, zoom: 1 })).toEqual({
      x: 656,
      y: 0,
      width: 608,
      height: 1080,
    })
  })
  it('clamps on the four edges', () => {
    const z = { zoom: 2 }
    const tl = cropRect(HD, '16:9', { x: 0, y: 0, ...z })
    const br = cropRect(HD, '16:9', { x: 1, y: 1, ...z })
    expect([tl.x, tl.y]).toEqual([0, 0])
    expect(br.x + br.width).toBe(1920)
    expect(br.y + br.height).toBe(1080)
  })
  it('zoom 3 divides the base size by 3 (even)', () => {
    const r = cropRect(HD, '16:9', { x: 0.5, y: 0.5, zoom: 3 })
    expect(r.width).toBe(640)
    expect(r.height).toBe(360)
  })
  it('4:3 frame with 16:9 keeps the full width and a small vertical slack', () => {
    const r = cropRect({ width: 1440, height: 1080 }, '16:9', {
      x: 0.5,
      y: 1,
      zoom: 1,
    })
    expect(r.width).toBe(1440)
    expect(r.height).toBe(810)
    expect(r.y).toBe(270)
  })
  it('always returns even sizes', () => {
    for (const ratio of ASPECT_RATIOS) {
      const r = cropRect({ width: 1281, height: 721 }, ratio, {
        x: 0.3,
        y: 0.7,
        zoom: 1.37,
      })
      expect(r.width % 2).toBe(0)
      expect(r.height % 2).toBe(0)
    }
  })
})

describe('clampCrop', () => {
  it('moves the stored center to where the agent really cuts', () => {
    const c = clampCrop(HD, '9:16', { x: 0, y: 0.2, zoom: 1 })
    expect(c.x).toBeCloseTo(304 / 1920, 2)
    expect(c.y).toBe(0.5)
  })
})

describe('videoRect', () => {
  it.each([
    ['9:16', 1080, 1920, 0],
    ['4:5', 1080, 1350, 285],
    ['1:1', 1080, 1080, 420],
    ['4:3', 1080, 810, 555],
    ['16:9', 1080, 608, 656],
  ] as const)('%s centered', (ratio, w, h, free) => {
    const r = videoRect(ratio, 'center')
    expect([r.width, r.height]).toEqual([w, h])
    expect(r.y).toBe(free)
  })
  it('high uses 30% of the free space', () => {
    expect(videoRect('1:1', 'high').y).toBe(Math.round(840 * 0.3))
  })
})

describe('logoSlots', () => {
  it('0 logos', () => expect(logoSlots(0)).toEqual([]))
  it('1 logo is centered in the band', () => {
    const [s] = logoSlots(1)
    expect(s.cx).toBe(540)
    expect(s.cy).toBe(Math.round(1920 * 0.68 + 1920 * 0.14 * 0.5))
  })
  it('2 logos share the row', () => {
    expect(logoSlots(2).map((s) => s.cx)).toEqual([270, 810])
  })
  it('3 logos: two on top, one centered below', () => {
    const s = logoSlots(3)
    expect(s[2].cx).toBe(540)
    expect(s[2].cy).toBeGreaterThan(s[0].cy)
  })
  it('4 logos make a 2x2 grid; box is 80% of the cell', () => {
    const s = logoSlots(4)
    expect(s.map((x) => x.cx)).toEqual([270, 810, 270, 810])
    expect(s[0].boxWidth).toBe(432)
  })
  it('caps at 4', () => expect(logoSlots(9)).toHaveLength(4))
})
