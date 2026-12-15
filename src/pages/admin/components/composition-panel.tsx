import type { ReactNode } from 'react'

import { Notice } from '@/components/notice'
import { TechnicalLabel } from '@/components/technical-label'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  ASPECT_RATIOS,
  type AspectRatio,
  type Background,
  BACKGROUNDS,
  MAX_ZOOM,
  MIN_ZOOM,
  type Shortcut,
  SHORTCUTS,
  type VideoPosition,
} from '@/lib/composition-geometry'
import type { CompositionEditorState } from '@/lib/schemas/camera-composition-schema'
import {
  SPONSOR_MAX_SCALE,
  SPONSOR_MIN_SCALE,
} from '@/lib/schemas/patrocinador-schema'
import { cn } from '@/lib/utils'

const BACKGROUND_LABELS: Record<Background, string> = {
  ondas: 'Ondas',
  quadra: 'Quadra',
  padrao: 'Padrão',
  liso: 'Liso',
}

const POSITION_LABELS: Record<VideoPosition, string> = {
  center: 'Centro',
  high: 'Mais alto',
}

export type PanelSponsor = {
  id: string
  name: string
  imageUrl: string | null
  scale: number
}

type CompositionPanelProps = {
  state: CompositionEditorState
  disabled?: boolean
  sponsors: PanelSponsor[]
  onShortcut: (shortcut: Shortcut) => void
  onAspectRatio: (ratio: AspectRatio) => void
  onZoom: (zoom: number) => void
  onVideoPosition: (position: VideoPosition) => void
  onBackground: (background: Background) => void
  onSponsorScale: (id: string, scale: number) => void
}

function Group({
  title,
  children,
  aside,
}: {
  title: string
  children: ReactNode
  aside?: ReactNode
}) {
  return (
    <fieldset className="border-border flex min-w-0 flex-col gap-3 border-t pt-4 first:border-t-0 first:pt-0">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden="true" className="flex items-baseline justify-between">
        <TechnicalLabel>{title}</TechnicalLabel>
        {aside}
      </div>
      {children}
    </fieldset>
  )
}

const decimal = (n: number) =>
  n.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

export function CompositionPanel({
  state,
  disabled,
  sponsors,
  onShortcut,
  onAspectRatio,
  onZoom,
  onVideoPosition,
  onBackground,
  onSponsorScale,
}: CompositionPanelProps) {
  return (
    <div className="flex flex-col gap-5">
      <Group title="Atalhos">
        <div className="flex flex-wrap gap-2">
          {SHORTCUTS.map((shortcut) => (
            <Button
              key={shortcut.id}
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => onShortcut(shortcut)}
            >
              {shortcut.label}
            </Button>
          ))}
        </div>
      </Group>

      <Group title="Proporção">
        <ToggleGroup
          type="single"
          aria-label="Proporção do recorte"
          value={state.aspectRatio}
          disabled={disabled}
          onValueChange={(value) => {
            if (value) onAspectRatio(value as AspectRatio)
          }}
          className="w-full"
        >
          {ASPECT_RATIOS.map((ratio) => (
            <ToggleGroupItem key={ratio} value={ratio} className="flex-1 px-1">
              {ratio}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Group>

      <Group
        title="Zoom"
        aside={
          <span className="text-foreground text-sm tabular-nums">
            {state.crop.zoom.toLocaleString('pt-BR', {
              maximumFractionDigits: 2,
            })}
            ×
          </span>
        }
      >
        <Slider
          aria-label="Zoom do recorte"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.05}
          disabled={disabled}
          value={[state.crop.zoom]}
          onValueChange={([zoom]) => onZoom(zoom)}
        />
      </Group>

      <Group title="Posição do vídeo">
        <ToggleGroup
          type="single"
          aria-label="Posição do vídeo na tela"
          value={state.videoPosition}
          disabled={disabled}
          onValueChange={(value) => {
            if (value) onVideoPosition(value as VideoPosition)
          }}
          className="w-full"
        >
          {(Object.keys(POSITION_LABELS) as VideoPosition[]).map((position) => (
            <ToggleGroupItem key={position} value={position} className="flex-1">
              {POSITION_LABELS[position]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Group>

      <Group title="Arte de fundo">
        <div
          role="radiogroup"
          aria-label="Arte de fundo"
          className="grid grid-cols-4 gap-2"
        >
          {BACKGROUNDS.map((background) => (
            <label
              key={background}
              className={cn(
                'group flex cursor-pointer flex-col gap-1.5',
                disabled && 'pointer-events-none opacity-50',
              )}
            >
              <input
                type="radio"
                name="background"
                value={background}
                checked={state.background === background}
                disabled={disabled}
                onChange={() => onBackground(background)}
                className="peer sr-only"
              />
              <img
                src={`/fundos/${background}.png`}
                alt=""
                draggable={false}
                className="border-border peer-checked:border-tg-brand-text peer-focus-visible:ring-ring/70 aspect-[9/16] w-full rounded-sm border-2 object-cover peer-focus-visible:ring-[3px]"
              />
              <span className="text-foreground text-center text-xs peer-checked:font-semibold">
                {BACKGROUND_LABELS[background]}
              </span>
            </label>
          ))}
        </div>
      </Group>

      <Group title="Patrocinadores">
        {sponsors.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Esta quadra não tem patrocinadores vinculados.
          </p>
        ) : (
          <ul className="flex flex-col">
            {sponsors.map((sponsor) => (
              <li
                key={sponsor.id}
                className="border-border flex flex-col border-b last:border-b-0"
              >
                <div className="flex items-center justify-between gap-2 pt-2">
                  <span className="text-foreground min-w-0 truncate text-sm font-medium">
                    {sponsor.name}
                  </span>
                  <span className="text-foreground text-sm tabular-nums">
                    {decimal(sponsor.scale)}
                  </span>
                </div>
                <Slider
                  aria-label={`Escala da logo de ${sponsor.name}`}
                  min={SPONSOR_MIN_SCALE}
                  max={SPONSOR_MAX_SCALE}
                  step={0.05}
                  disabled={disabled}
                  value={[sponsor.scale]}
                  onValueChange={([scale]) => onSponsorScale(sponsor.id, scale)}
                />
              </li>
            ))}
          </ul>
        )}
        <Notice tone="info">
          A escala vale para este patrocinador em todas as quadras.
        </Notice>
      </Group>
    </div>
  )
}
