import { Check, Move, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

type AvatarCropDialogProps = {
  open: boolean
  imageFile: File | null
  onCrop: (file: File) => void
  onCancel: () => void
}

const MIN_ZOOM = 1
const MAX_ZOOM = 3
const ZOOM_STEP = 0.1
const MOVE_STEP = 20

// square crop dialog with touch and keyboard support.
// outputs a 1:1 webp image at 512px minimum (considering devicePixelRatio).
export function AvatarCropDialog({
  open,
  imageFile,
  onCrop,
  onCancel,
}: AvatarCropDialogProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const objectUrlRef = useRef<string | null>(null)

  // cleanup object URL on unmount or when image changes
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = null
      }
    }
  }, [])

  // load image when file changes
  useEffect(() => {
    if (!imageFile) {
      setImageUrl(null)
      imageRef.current = null
      return
    }

    const url = URL.createObjectURL(imageFile)
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
    }
    objectUrlRef.current = url
    setImageUrl(url)

    const img = new Image()
    img.onload = () => {
      imageRef.current = img
      // reset state for new image
      setOffset({ x: 0, y: 0 })
      setZoom(1)
    }
    img.src = url
  }, [imageFile])

  // reset state when dialog closes
  useEffect(() => {
    if (!open) {
      setOffset({ x: 0, y: 0 })
      setZoom(1)
      setIsDragging(false)
    }
  }, [open])

  // handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!imageRef.current) return

      const container = containerRef.current
      if (!container) return

      const step = MOVE_STEP / zoom

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault()
          setOffset((prev) => ({ ...prev, x: prev.x + step }))
          break
        case 'ArrowRight':
          e.preventDefault()
          setOffset((prev) => ({ ...prev, x: prev.x - step }))
          break
        case 'ArrowUp':
          e.preventDefault()
          setOffset((prev) => ({ ...prev, y: prev.y + step }))
          break
        case 'ArrowDown':
          e.preventDefault()
          setOffset((prev) => ({ ...prev, y: prev.y - step }))
          break
        case '+':
        case '=':
        case 'PageUp':
          e.preventDefault()
          setZoom((prev) => Math.min(prev + ZOOM_STEP, MAX_ZOOM))
          break
        case '-':
        case '_':
        case 'PageDown':
          e.preventDefault()
          setZoom((prev) => Math.max(prev - ZOOM_STEP, MIN_ZOOM))
          break
        default:
          break
      }
    },
    [zoom],
  )

  // handle mouse/touch drag
  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return // only left click
      setIsDragging(true)
      setDragStart({ x: e.clientX - offset.x * zoom, y: e.clientY - offset.y * zoom })
      ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    },
    [offset, zoom],
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return
      const newX = (e.clientX - dragStart.x) / zoom
      const newY = (e.clientY - dragStart.y) / zoom
      setOffset({ x: newX, y: newY })
    },
    [isDragging, dragStart, zoom],
  )

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    setIsDragging(false)
    ;(e.target as HTMLElement).releasePointerCapture(e.pointerId)
  }, [])

  // handle wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP
    setZoom((prev) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, prev + delta)))
  }, [])

  // zoom buttons
  const zoomIn = useCallback(() => {
    setZoom((prev) => Math.min(prev + ZOOM_STEP * 2, MAX_ZOOM))
  }, [])

  const zoomOut = useCallback(() => {
    setZoom((prev) => Math.max(prev - ZOOM_STEP * 2, MIN_ZOOM))
  }, [])

  // perform the crop and output a square webp file
  const handleCrop = useCallback(() => {
    if (!imageRef.current || !canvasRef.current) return

    const img = imageRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // output size: 512px minimum, scaled by device pixel ratio for sharpness
    const dpr = window.devicePixelRatio || 1
    const outputSize = Math.round(512 * dpr)
    canvas.width = outputSize
    canvas.height = outputSize

    // calculate the crop area in image coordinates
    // the crop area is always 1:1, shown in the center of the container
    const containerSize = 280 // matches the preview container size

    // image dimensions scaled to fit container
    const imgAspect = img.width / img.height
    let scaledWidth: number
    let scaledHeight: number

    if (imgAspect > 1) {
      // landscape: height fits container, width may overflow
      scaledHeight = containerSize
      scaledWidth = containerSize * imgAspect
    } else {
      // portrait: width fits container, height may overflow
      scaledWidth = containerSize
      scaledHeight = containerSize / imgAspect
    }

    // apply zoom
    const zoomedWidth = scaledWidth * zoom
    const zoomedHeight = scaledHeight * zoom

    // crop size in preview coordinates (always square, fits container)
    const cropPreviewSize = containerSize

    // convert preview coordinates to image coordinates
    // center of preview is the crop center
    const centerX = scaledWidth / 2 + offset.x
    const centerY = scaledHeight / 2 + offset.y

    // crop size in scaled image coordinates
    const cropScaledSize = cropPreviewSize / zoom

    // convert to original image coordinates
    const scaleX = img.width / scaledWidth
    const scaleY = img.height / scaledHeight

    const cropX = (centerX - cropScaledSize / 2) * scaleX
    const cropY = (centerY - cropScaledSize / 2) * scaleY
    const cropSize = cropScaledSize * scaleX

    // draw the cropped area to canvas
    ctx.drawImage(
      img,
      cropX,
      cropY,
      cropSize,
      cropSize,
      0,
      0,
      outputSize,
      outputSize,
    )

    // convert to webp blob
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const croppedFile = new File([blob], 'avatar.webp', {
          type: 'image/webp',
        })
        onCrop(croppedFile)
      },
      'image/webp',
      0.9,
    )
  }, [offset, zoom, onCrop])

  if (!imageFile || !imageUrl) return null

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Recortar foto</DialogTitle>
        </DialogHeader>

        <div
          ref={containerRef}
          className="relative mx-auto aspect-square w-[280px] cursor-move overflow-hidden rounded-lg bg-muted"
          onKeyDown={handleKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onWheel={handleWheel}
          tabIndex={0}
          role="application"
          aria-label="Área de recorte. Use as setas para mover, + e - para zoom."
          // eslint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
        >
          {/* the image */}
          <img
            src={imageUrl}
            alt="Preview"
            draggable={false}
            className="absolute h-full w-full object-contain"
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
              transformOrigin: 'center',
            }}
          />

          {/* square crop overlay */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="pointer-events-none absolute aspect-square w-full border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]"
              aria-hidden="true"
            />
          </div>

          {/* focus indicator */}
          <div
            className={cn(
              'pointer-events-none absolute inset-0 rounded-lg ring-2 ring-primary ring-offset-2 ring-offset-background transition-opacity',
              isDragging ? 'opacity-100' : 'opacity-0',
            )}
            aria-hidden="true"
          />

          {/* hidden canvas for output */}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* instructions */}
        <p className="text-muted-foreground text-center text-xs">
          Arraste para mover. Use <kbd className="rounded bg-muted px-1">+</kbd> e{' '}
          <kbd className="rounded bg-muted px-1">-</kbd> para zoom.
        </p>

        {/* zoom controls */}
        <div className="flex items-center justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={zoomOut}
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
            onClick={zoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Aumentar zoom"
          >
            <ZoomIn className="size-4" />
          </Button>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={onCancel}>
            <X />
            Cancelar
          </Button>
          <Button type="button" onClick={handleCrop}>
            <Check />
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
