// pure copy of the "contrato de geometria" of pi2-replay-agent (README, #19 and
// src/watermark.js). the preview is only honest if these numbers match the
// agent, so change them there first and open an issue here.

export const ASPECT_RATIOS = ['9:16', '4:5', '1:1', '4:3', '16:9'] as const
export type AspectRatio = (typeof ASPECT_RATIOS)[number]

export const VIDEO_POSITIONS = ['center', 'high'] as const
export type VideoPosition = (typeof VIDEO_POSITIONS)[number]

export const BACKGROUNDS = ['ondas', 'quadra', 'padrao', 'liso'] as const
export type Background = (typeof BACKGROUNDS)[number]

export type Size = { width: number; height: number }
export type Rect = { x: number; y: number; width: number; height: number }
export type Crop = { x: number; y: number; zoom: number }

export const MIN_ZOOM = 1
export const MAX_ZOOM = 3

// output canvas used by the preview (the agent renders 720x1280, same ratio)
export const OUTPUT: Size = { width: 1080, height: 1920 }

// agent's `watermark.js` (v0.6.0, single row): band of logos from y 1530 to
// 1680 of 1080x1920, above the player controls, with 40 px of side margin
const BAND_TOP = 1530 / 1920
const BAND_HEIGHT = 150 / 1920
const BAND_MARGIN = 40 / 1080
const CELL_FILL = 0.8
export const MAX_LOGOS = 4
export const LOGO_OPACITY = 0.85

// bounding box of the app mark on 1080x1920 (briefing of pi2-frontend#184)
export const APP_MARK_BOX: Rect = { x: 654, y: 84, width: 341, height: 82 }

// bottom 10% belongs to the player controls
export const SAFE_ZONES = {
  bottomFraction: 0.1,
  appMark: APP_MARK_BOX,
}

export function ratioValue(ratio: AspectRatio): number {
  const [w, h] = ratio.split(':').map(Number)
  return w / h
}

const clamp = (n: number, min: number, max: number) =>
  Math.min(Math.max(n, min), max)

// ffmpeg's yuv420p needs even sizes
const even = (n: number) => Math.max(2, 2 * Math.round(n / 2))
const evenPos = (n: number) => 2 * Math.round(n / 2)

export function clampZoom(zoom: number): number {
  return clamp(zoom, MIN_ZOOM, MAX_ZOOM)
}

/** crop rectangle, in frame pixels, exactly as the agent cuts it. */
export function cropRect(frame: Size, ratio: AspectRatio, crop: Crop): Rect {
  const r = ratioValue(ratio)
  const cw0 = Math.min(frame.width, frame.height * r)
  const ch0 = cw0 / r
  const zoom = clampZoom(crop.zoom)
  const width = Math.min(even(cw0 / zoom), frame.width)
  const height = Math.min(even(ch0 / zoom), frame.height)
  const cx = crop.x * frame.width
  const cy = crop.y * frame.height
  // clamp first, then round to even (odd values break yuv420p)
  const x = Math.min(
    evenPos(clamp(cx - width / 2, 0, frame.width - width)),
    frame.width - width,
  )
  const y = Math.min(
    evenPos(clamp(cy - height / 2, 0, frame.height - height)),
    frame.height - height,
  )
  return { x, y, width, height }
}

/**
 * center the stored crop is "really" at, after the clamp, so what the admin
 * sees is what the agent cuts. rounded to 3 decimals as the API requires.
 */
export function clampCrop(frame: Size, ratio: AspectRatio, crop: Crop): Crop {
  const zoom = Math.round(clampZoom(crop.zoom) * 100) / 100
  const rect = cropRect(frame, ratio, { ...crop, zoom })
  const round3 = (n: number) => Math.round(n * 1000) / 1000
  return {
    x: round3(clamp((rect.x + rect.width / 2) / frame.width, 0, 1)),
    y: round3(clamp((rect.y + rect.height / 2) / frame.height, 0, 1)),
    zoom,
  }
}

/** where the video sits on the 1080x1920 canvas. */
export function videoRect(ratio: AspectRatio, position: VideoPosition): Rect {
  const { width: W, height: H } = OUTPUT
  const r = ratioValue(ratio)
  let width = W
  let height = even(W / r)
  if (height > H) {
    height = H
    width = even(H * r)
  }
  const free = H - height
  const y = position === 'high' ? free * 0.3 : free / 2
  return { x: (W - width) / 2, y: Math.round(y), width, height }
}

export type LogoSlot = {
  cx: number
  cy: number
  boxWidth: number
  boxHeight: number
}

/**
 * cells of the sponsor logos: one row, side by side and centered as a group.
 * a lone logo gets the width of two cells, like the agent does.
 */
export function logoSlots(n: number, size: Size = OUTPUT): LogoSlot[] {
  const count = clamp(Math.floor(n), 0, MAX_LOGOS)
  const cellWidth = (size.width * (1 - 2 * BAND_MARGIN)) / Math.max(count, 2)
  const bandHeight = size.height * BAND_HEIGHT
  const cy = Math.round(size.height * BAND_TOP + bandHeight / 2)
  return Array.from({ length: count }, (_, i) => ({
    cx: Math.round(size.width / 2 + (i - (count - 1) / 2) * cellWidth),
    cy,
    boxWidth: even(cellWidth * CELL_FILL),
    boxHeight: even(bandHeight * CELL_FILL),
  }))
}

export type Shortcut = {
  id: 'quadra-inteira' | 'meia-quadra' | 'jogada-central'
  label: string
  aspectRatio: AspectRatio
  zoom: number
}

export const SHORTCUTS: Shortcut[] = [
  {
    id: 'quadra-inteira',
    label: 'Quadra inteira',
    aspectRatio: '16:9',
    zoom: 1,
  },
  { id: 'meia-quadra', label: 'Meia quadra', aspectRatio: '4:5', zoom: 1 },
  {
    id: 'jogada-central',
    label: 'Jogada central',
    aspectRatio: '9:16',
    zoom: 1.2,
  },
]
