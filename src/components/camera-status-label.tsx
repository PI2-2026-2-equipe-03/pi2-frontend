import { CircleCheck, VideoOff, Wrench } from 'lucide-react'

import { type CameraStatusIcon, cameraStatusMeta } from '@/lib/camera-status'
import { cn } from '@/lib/utils'

const ICONS = {
  ativa: CircleCheck,
  inativa: VideoOff,
  manutencao: Wrench,
} satisfies Record<CameraStatusIcon, typeof CircleCheck>

type CameraStatusLabelProps = {
  status: string
  className?: string
}

// status is the glyph plus the word; color only reinforces it. the text stays
// in foreground (the status colors do not all reach 4.5:1 as text), and each
// state has its own shape so it survives grayscale.
export function CameraStatusLabel({
  status,
  className,
}: CameraStatusLabelProps) {
  const meta = cameraStatusMeta(status)
  const Icon = ICONS[meta.icon]

  return (
    <span
      data-slot="camera-status-label"
      data-status={meta.icon}
      title={meta.description}
      className={cn(
        'text-foreground inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap',
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'size-4 shrink-0',
          meta.icon === 'ativa' && 'text-success',
          meta.icon === 'manutencao' && 'text-warning-strong',
          meta.icon === 'inativa' && 'text-muted-foreground',
        )}
      />
      {meta.label}
      <span className="sr-only">. {meta.description}</span>
    </span>
  )
}
