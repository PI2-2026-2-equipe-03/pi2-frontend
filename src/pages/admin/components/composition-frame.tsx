import { TriangleAlert } from 'lucide-react'
import {
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useRef,
  useState,
} from 'react'

import { CourtGraphic } from '@/components/court-graphic'
import { TechnicalLabel } from '@/components/technical-label'
import {
  type AspectRatio,
  clampCrop,
  type Crop,
  cropRect,
  type Size,
} from '@/lib/composition-geometry'
import type { CompositionView } from '@/lib/types'
import { cn } from '@/lib/utils'

import {
  describeCrop,
  FALLBACK_FRAME,
  formatAgo,
  formatDayAndTime,
} from './composition-format'

const STALE_FRAME_MINUTES = 60
const ARROW_STEP = 0.01
const ARROW_STEP_SHIFT = 0.05
const ZOOM_STEP = 0.05

type CompositionFrameProps = {
  frame: CompositionView['frame']
  aspectRatio: AspectRatio
  crop: Crop
  onCropChange: (crop: Crop) => void
}

// the crop rectangle is a 2D control, so role="slider" does not fit: it is a
// focusable group with the keys explained by aria-describedby. dragging never
// calls the api, only Salvar does (rate limit)
export function CompositionFrame({
  frame,
  aspectRatio,
  crop,
  onCropChange,
}: CompositionFrameProps) {
  const helpId = useId()
  const stageRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{
    px: number
    py: number
    cx: number
    cy: number
  } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  const size: Size = frame ?? FALLBACK_FRAME
  const rect = cropRect(size, aspectRatio, crop)
  // the center the agent will really cut around, after the clamp
  const center: Crop = {
    x: (rect.x + rect.width / 2) / size.width,
    y: (rect.y + rect.height / 2) / size.height,
    zoom: crop.zoom,
  }

  function commit(next: Crop) {
    const clamped = clampCrop(size, aspectRatio, next)
    onCropChange(clamped)
    return clamped
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    event.currentTarget.focus()
    drag.current = {
      px: event.clientX,
      py: event.clientY,
      cx: center.x,
      cy: center.y,
    }
    setDragging(true)
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    const stage = stageRef.current
    if (!start || !stage) return
    const bounds = stage.getBoundingClientRect()
    commit({
      x: start.cx + (event.clientX - start.px) / bounds.width,
      y: start.cy + (event.clientY - start.py) / bounds.height,
      zoom: crop.zoom,
    })
  }

  function handlePointerEnd() {
    if (!drag.current) return
    drag.current = null
    setDragging(false)
    setAnnouncement(describeCrop(center))
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? ARROW_STEP_SHIFT : ARROW_STEP
    let next: Crop | null = null
    switch (event.key) {
      case 'ArrowLeft':
        next = { ...center, x: center.x - step }
        break
      case 'ArrowRight':
        next = { ...center, x: center.x + step }
        break
      case 'ArrowUp':
        next = { ...center, y: center.y - step }
        break
      case 'ArrowDown':
        next = { ...center, y: center.y + step }
        break
      case '+':
      case '=':
        next = { ...center, zoom: center.zoom + ZOOM_STEP }
        break
      case '-':
      case '_':
        next = { ...center, zoom: center.zoom - ZOOM_STEP }
        break
    }
    if (!next) return
    event.preventDefault()
    setAnnouncement(describeCrop(commit(next)))
  }

  const capturedMinutes = frame
    ? (Date.now() - frame.capturedAt.getTime()) / 60_000
    : 0
  const stale = frame !== null && capturedMinutes > STALE_FRAME_MINUTES

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={stageRef}
        style={{ aspectRatio: `${size.width} / ${size.height}` }}
        className="bg-muted border-border relative w-full touch-none overflow-hidden rounded-md border select-none"
      >
        {frame ? (
          <img
            src={frame.url}
            alt="Frame de referência da câmera"
            draggable={false}
            className="absolute inset-0 size-full object-fill"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center"
          >
            <CourtGraphic className="size-full object-cover" />
          </div>
        )}

        <div
          role="group"
          tabIndex={0}
          aria-label="Região do recorte"
          aria-describedby={helpId}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={handleKeyDown}
          style={{
            left: `${(rect.x / size.width) * 100}%`,
            top: `${(rect.y / size.height) * 100}%`,
            width: `${(rect.width / size.width) * 100}%`,
            height: `${(rect.height / size.height) * 100}%`,
            // the mask is the shadow of the rectangle itself: it always matches
            boxShadow: '0 0 0 100vmax oklch(0.2 0.03 260 / 0.62)',
          }}
          className={cn(
            'absolute rounded-xs border-2 border-white outline-none',
            'focus-visible:ring-tg-brand-yellow focus-visible:ring-[3px]',
            dragging ? 'cursor-grabbing' : 'cursor-grab',
          )}
        >
          <span
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 before:absolute before:top-1/2 before:left-0 before:h-px before:w-full before:bg-white/80 after:absolute after:top-0 after:left-1/2 after:h-full after:w-px after:bg-white/80"
          />
        </div>
      </div>

      <p id={helpId} className="sr-only">
        Use as setas para mover o recorte em 1% do frame, Shift com as setas
        para mover em 5%, e mais ou menos para mudar o zoom.
      </p>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <TechnicalLabel
          className={cn(
            'flex items-center gap-1.5',
            stale && 'text-foreground',
          )}
          data-stale={stale || undefined}
        >
          {stale ? (
            <TriangleAlert
              aria-hidden="true"
              className="text-warning-strong size-3.5"
            />
          ) : null}
          {frame
            ? stale
              ? `frame de ${formatDayAndTime(frame.capturedAt)}`
              : `frame ${frame.source === 'agent' ? 'do agente' : 'enviado'} · ${formatAgo(frame.capturedAt)}`
            : 'quadra desenhada · sem frame da câmera'}
        </TechnicalLabel>
        <TechnicalLabel aria-hidden="true">
          {describeCrop(center)}
        </TechnicalLabel>
      </div>
    </div>
  )
}
