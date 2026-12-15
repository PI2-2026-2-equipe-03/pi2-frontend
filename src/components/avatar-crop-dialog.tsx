import { Check, X, ZoomIn, ZoomOut } from 'lucide-react'
import type React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const MIN_ZOOM = 1
const MAX_ZOOM = 4
const ZOOM_STEP = 0.2
const MOVE_STEP = 16
// the backend resizes the upload to 512px and converts it to webp, so the
// canvas only has to match that target: more pixels would just inflate the file
const OUTPUT_SIZE = 512

type Offset = { x: number; y: number }

type AvatarCropDialogProps = {
  open: boolean
  imageFile: File | null
  onCrop: (file: File) => void
  onCancel: () => void
}

// square avatar crop, done by hand on a canvas: touch (drag + pinch), wheel and
// keyboard all move the same square window. the output is always 1:1.
export function AvatarCropDialog({
  open,
  imageFile,
  onCrop,
  onCancel,
}: AvatarCropDialogProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(MIN_ZOOM)
  const [isDragging, setIsDragging] = useState(false)

  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const imageBoxRef = useRef<{ width: number; height: number } | null>(null)
  const objectUrlRef = useRef<string | null>(null)
  // pointers live in a ref, not state: pointermove must not re-render on every
  // frame of a drag
  const pointersRef = useRef(new Map<number, Offset>())
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null)
  const pinchMovedRef = useRef(false)

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = null
      }
    }
  }, [])

  // load the picked file, and reset the window for the new picture
  useEffect(() => {
    if (!imageFile) {
      setImageUrl(null)
      imageRef.current = null
      imageBoxRef.current = null
      return
    }

    const url = URL.createObjectURL(imageFile)
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    objectUrlRef.current = url
    setImageUrl(url)
    setOffset({ x: 0, y: 0 })
    setZoom(MIN_ZOOM)

    const img = new Image()
    img.onload = () => {
      imageRef.current = img
      imageBoxRef.current = {
        width: img.naturalWidth,
        height: img.naturalHeight,
      }
    }
    img.src = url
  }, [imageFile])

  // content size in css px, with the picture scaled to cover the square
  function contentSize(box: { width: number; height: number }, size: number) {
    const aspect = box.width / box.height
    return aspect >= 1
      ? { width: size * aspect, height: size }
      : { width: size, height: size / aspect }
  }

  // the square window never leaves the picture: pan is clamped to what is left
  const clampOffset = useCallback((next: Offset, zoomValue: number): Offset => {
    const box = imageBoxRef.current
    const size = containerRef.current?.getBoundingClientRect().width
    if (!box || !size) return { x: 0, y: 0 }
    const content = contentSize(box, size)
    const limitX = Math.max(0, (content.width * zoomValue) / 2 - size / 2)
    const limitY = Math.max(0, (content.height * zoomValue) / 2 - size / 2)
    return {
      x: Math.min(limitX, Math.max(-limitX, next.x)),
      y: Math.min(limitY, Math.max(-limitY, next.y)),
    }
  }, [])

  const panBy = useCallback(
    (delta: Offset) => {
      setOffset((prev) =>
        clampOffset({ x: prev.x + delta.x, y: prev.y + delta.y }, zoom),
      )
    },
    [clampOffset, zoom],
  )

  const zoomTo = useCallback((value: number) => {
    setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value)))
  }, [])

  // keyboard is a first-class path, not a fallback: arrows pan, +/- and
  // page up/down zoom
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      const step = MOVE_STEP
      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault()
          panBy({ x: step, y: 0 })
          break
        case 'ArrowRight':
          event.preventDefault()
          panBy({ x: -step, y: 0 })
          break
        case 'ArrowUp':
          event.preventDefault()
          panBy({ x: 0, y: step })
          break
        case 'ArrowDown':
          event.preventDefault()
          panBy({ x: 0, y: -step })
          break
        case '+':
        case '=':
        case 'PageUp':
          event.preventDefault()
          zoomTo(zoom + ZOOM_STEP)
          break
        case '-':
        case '_':
        case 'PageDown':
          event.preventDefault()
          zoomTo(zoom - ZOOM_STEP)
          break
        default:
          break
      }
    },
    [panBy, zoom, zoomTo],
  )

  const handlePointerDown = useCallback(
    (event: React.PointerEvent) => {
      if (event.button !== 0) return
      pointersRef.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      })
      if (pointersRef.current.size === 2) {
        const [a, b] = [...pointersRef.current.values()]
        pinchRef.current = {
          distance: Math.hypot(a.x - b.x, a.y - b.y),
          zoom,
        }
        pinchMovedRef.current = false
      } else {
        setIsDragging(true)
      }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    [zoom],
  )

  const handlePointerMove = useCallback(
    (event: React.PointerEvent) => {
      const previous = pointersRef.current.get(event.pointerId)
      if (!previous) return
      const next = { x: event.clientX, y: event.clientY }
      pointersRef.current.set(event.pointerId, next)

      // two fingers: pinch wins over the drag that started it
      if (pointersRef.current.size === 2 && pinchRef.current) {
        const [a, b] = [...pointersRef.current.values()]
        const distance = Math.hypot(a.x - b.x, a.y - b.y)
        const ratio = distance / (pinchRef.current.distance || 1)
        const target = Math.min(
          MAX_ZOOM,
          Math.max(MIN_ZOOM, pinchRef.current.zoom * ratio),
        )
        setZoom(target)
        setOffset((prev) => clampOffset(prev, target))
        pinchMovedRef.current = true
        return
      }

      if (!isDragging) return
      panBy({ x: next.x - previous.x, y: next.y - previous.y })
    },
    [clampOffset, isDragging, panBy],
  )

  const handlePointerUp = useCallback((event: React.PointerEvent) => {
    pointersRef.current.delete(event.pointerId)
    if (pointersRef.current.size < 2) pinchRef.current = null
    if (pointersRef.current.size === 0) setIsDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }, [])

  const handleWheel = useCallback(
    (event: React.WheelEvent) => {
      event.preventDefault()
      zoomTo(event.deltaY > 0 ? zoom - ZOOM_STEP : zoom + ZOOM_STEP)
    },
    [zoom, zoomTo],
  )

  const handleCrop = useCallback(() => {
    const img = imageRef.current
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!img || !canvas || !container) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const size = container.getBoundingClientRect().width
    // the picture scaled to cover the square window (object-cover), in css px
    const content = contentSize({ width: img.width, height: img.height }, size)
    // source pixels per css pixel of that scaled picture
    const factor = img.width / content.width

    // the window is always square: size css px on screen, before zoom
    const cropSize = size / zoom / factor
    // source pixel at the centre of the window. the img is centred by the
    // object-cover, so the picture centre is the window centre before panning
    const centerX = img.width / 2 - (offset.x / zoom) * factor
    const centerY = img.height / 2 - (offset.y / zoom) * factor

    const cropX = Math.max(0, centerX - cropSize / 2)
    const cropY = Math.max(0, centerY - cropSize / 2)

    canvas.width = OUTPUT_SIZE
    canvas.height = OUTPUT_SIZE
    ctx.drawImage(
      img,
      cropX,
      cropY,
      cropSize,
      cropSize,
      0,
      0,
      OUTPUT_SIZE,
      OUTPUT_SIZE,
    )

    canvas.toBlob(
      (blob) => {
        if (!blob) return
        onCrop(new File([blob], 'avatar.webp', { type: 'image/webp' }))
      },
      'image/webp',
      0.9,
    )
  }, [offset, zoom, onCrop])

  if (!imageFile || !imageUrl) return null

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Recortar foto</DialogTitle>
        </DialogHeader>

        <DialogBody>
          <div
            ref={containerRef}
            className={cn(
              'relative mx-auto aspect-square w-[280px] max-w-full touch-none overflow-hidden rounded-lg bg-black/70',
              isDragging ? 'cursor-grabbing' : 'cursor-grab',
            )}
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            tabIndex={0}
            role="application"
            aria-label="Área de recorte da foto de perfil"
            aria-describedby="crop-instructions"
          >
            <img
              src={imageUrl}
              alt=""
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover select-none"
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                transformOrigin: 'center',
              }}
            />

            {/* the square that is kept, with the outside dimmed */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 shadow-[inset_0_0_0_9999px_rgba(0,0,0,0.5)]"
            />
            <div
              aria-hidden
              className="ring-background pointer-events-none absolute inset-0 rounded-lg ring-2"
            />

            <canvas ref={canvasRef} className="hidden" />
          </div>

          <p
            id="crop-instructions"
            className="text-muted-foreground text-center text-xs"
          >
            Arraste para mover. Setas movem,{' '}
            <kbd className="bg-muted rounded px-1">+</kbd> e{' '}
            <kbd className="bg-muted rounded px-1">-</kbd> aproximam.
          </p>

          <div className="flex items-center justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => zoomTo(zoom - ZOOM_STEP * 2)}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Diminuir zoom"
            >
              <ZoomOut className="size-4" />
            </Button>
            <span className="w-12 text-center text-sm tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => zoomTo(zoom + ZOOM_STEP * 2)}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Aumentar zoom"
            >
              <ZoomIn className="size-4" />
            </Button>
          </div>
        </DialogBody>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={onCancel}>
            <X />
            Cancelar
          </Button>
          <Button type="button" onClick={handleCrop}>
            <Check />
            Recortar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
