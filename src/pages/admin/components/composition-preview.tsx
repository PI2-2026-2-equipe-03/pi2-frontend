import { type CSSProperties, useId, useState } from 'react'

import { Logo } from '@/components/logo'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import {
  APP_MARK_BOX,
  type AspectRatio,
  type Background,
  type Crop,
  cropRect,
  LOGO_OPACITY,
  logoSlots,
  MAX_LOGOS,
  OUTPUT,
  SAFE_ZONES,
  type VideoPosition,
  videoRect,
} from '@/lib/composition-geometry'
import type { CompositionView } from '@/lib/types'
import { cn } from '@/lib/utils'

export type PreviewLogo = { id: string; url: string; scale: number }

type CompositionPreviewProps = {
  frame: CompositionView['frame']
  aspectRatio: AspectRatio
  videoPosition: VideoPosition
  background: Background
  crop: Crop
  logos: PreviewLogo[]
}

const pctX = (n: number) => `${(n / OUTPUT.width) * 100}%`
const pctY = (n: number) => `${(n / OUTPUT.height) * 100}%`

// html/css on purpose, not canvas: sharp at any zoom, and every box is the
// agent's own number in % of 1080x1920 (composition-geometry.ts)
export function CompositionPreview({
  frame,
  aspectRatio,
  videoPosition,
  background,
  crop,
  logos,
}: CompositionPreviewProps) {
  const zonesId = useId()
  const [showZones, setShowZones] = useState(false)

  const video = videoRect(aspectRatio, videoPosition)
  const shown = logos.filter((logo) => logo.url).slice(0, MAX_LOGOS)
  const slots = logoSlots(shown.length)

  let frameStyle: CSSProperties = {}
  if (frame) {
    const cut = cropRect(frame, aspectRatio, crop)
    const freeX = frame.width - cut.width
    const freeY = frame.height - cut.height
    frameStyle = {
      backgroundImage: `url("${frame.url}")`,
      backgroundRepeat: 'no-repeat',
      backgroundSize: `${(frame.width / cut.width) * 100}% ${(frame.height / cut.height) * 100}%`,
      backgroundPosition: `${freeX > 0 ? (cut.x / freeX) * 100 : 0}% ${freeY > 0 ? (cut.y / freeY) * 100 : 0}%`,
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        role="img"
        aria-label={`Prévia do replay em ${aspectRatio}, vídeo ${videoPosition === 'high' ? 'mais alto' : 'ao centro'}`}
        className="border-border @container relative aspect-[9/16] w-full max-w-[18rem] overflow-hidden rounded-md border bg-[#0b2a75]"
      >
        <img
          src={`/fundos/${background}.png`}
          alt=""
          draggable={false}
          className="absolute inset-0 size-full object-fill"
        />

        <div
          // no frame: a dark neutral stands in for the video, so the mark
          // and the logos keep their contrast
          className={cn(
            'absolute',
            frame ? 'bg-muted' : 'bg-[oklch(0.3_0.03_260)]',
          )}
          style={{
            left: pctX(video.x),
            top: pctY(video.y),
            width: pctX(video.width),
            height: pctY(video.height),
            ...frameStyle,
          }}
        />

        {slots.map((slot, index) => {
          const logo = shown[index]
          const width = slot.boxWidth * logo.scale
          const height = slot.boxHeight * logo.scale
          return (
            <img
              key={logo.id}
              src={logo.url}
              alt=""
              draggable={false}
              className="absolute object-contain"
              style={{
                left: pctX(slot.cx - width / 2),
                top: pctY(slot.cy - height / 2),
                width: pctX(width),
                height: pctY(height),
                opacity: LOGO_OPACITY,
              }}
            />
          )
        })}

        <div
          aria-hidden="true"
          className="absolute flex items-center justify-center text-white"
          style={{
            left: pctX(APP_MARK_BOX.x),
            top: pctY(APP_MARK_BOX.y),
            width: pctX(APP_MARK_BOX.width),
            height: pctY(APP_MARK_BOX.height),
            fontSize: '6.6cqw',
          }}
        >
          <Logo />
        </div>

        {showZones ? (
          <div aria-hidden="true">
            <div
              className="absolute inset-x-0 bottom-0 border-t border-dashed border-white bg-[oklch(0.57_0.21_25/0.4)]"
              style={{ height: `${SAFE_ZONES.bottomFraction * 100}%` }}
            />
            <div
              className="absolute border border-dashed border-white bg-[oklch(0.57_0.21_25/0.4)]"
              style={{
                left: pctX(SAFE_ZONES.appMark.x),
                top: pctY(SAFE_ZONES.appMark.y),
                width: pctX(SAFE_ZONES.appMark.width),
                height: pctY(SAFE_ZONES.appMark.height),
              }}
            />
          </div>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id={zonesId}
          checked={showZones}
          onCheckedChange={(checked) => setShowZones(checked === true)}
        />
        <Label htmlFor={zonesId} className="text-sm font-normal">
          Mostrar zonas seguras
        </Label>
      </div>
      <p className="text-muted-foreground text-xs text-pretty">
        Prévia aproximada: o replay final é gerado pelo agente.
      </p>
    </div>
  )
}
