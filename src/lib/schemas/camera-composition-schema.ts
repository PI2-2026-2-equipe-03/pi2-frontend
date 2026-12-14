import { z } from 'zod'

import type { SaveCompositionBody } from '@/lib/api/camera-composition'
import {
  ASPECT_RATIOS,
  BACKGROUNDS,
  VIDEO_POSITIONS,
} from '@/lib/composition-geometry'

// the single source of truth for the editor state; limits match the backend
// (x/y up to 3 decimals, zoom up to 2), so a valid draft never comes back 400
export const compositionEditorSchema = z.object({
  aspectRatio: z.enum(ASPECT_RATIOS),
  crop: z.object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    zoom: z.number().min(1).max(3),
  }),
  videoPosition: z.enum(VIDEO_POSITIONS),
  background: z.enum(BACKGROUNDS),
})

export type CompositionEditorState = z.infer<typeof compositionEditorSchema>

const round = (n: number, places: number) => {
  const k = 10 ** places
  return Math.round(n * k) / k
}

export function toSaveBody(
  state: CompositionEditorState,
  expectedVersion: number | null,
): SaveCompositionBody {
  return {
    aspectRatio: state.aspectRatio,
    crop: {
      x: round(state.crop.x, 3),
      y: round(state.crop.y, 3),
      zoom: round(state.crop.zoom, 2),
    },
    videoPosition: state.videoPosition,
    background: state.background,
    expectedVersion,
  }
}

export function compositionStatesEqual(
  a: CompositionEditorState,
  b: CompositionEditorState,
) {
  return (
    a.aspectRatio === b.aspectRatio &&
    a.videoPosition === b.videoPosition &&
    a.background === b.background &&
    a.crop.x === b.crop.x &&
    a.crop.y === b.crop.y &&
    a.crop.zoom === b.crop.zoom
  )
}
