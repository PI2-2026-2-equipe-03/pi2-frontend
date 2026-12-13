import { CircleSlash } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import type { CameraStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

const CAMERA_STATUS: Record<
  CameraStatus,
  { label: string; variant: 'success' | 'secondary' | 'warning' }
> = {
  ativa: { label: 'Ativa', variant: 'success' },
  inativa: { label: 'Inativa', variant: 'secondary' },
  manutencao: { label: 'Manutenção', variant: 'warning' },
}

export function CameraStatusBadge({ status }: { status: CameraStatus }) {
  const { label, variant } = CAMERA_STATUS[status]
  return <Badge variant={variant}>{label}</Badge>
}

// court availability is a boolean and has no maintenance state; it is drawn as
// a square mono tag so it cannot be read as a camera status (round glyph +
// sentence-case word, see CameraStatusLabel). the word always carries it.
// "Indisponível" uses a neutral muted color with CircleSlash icon per design
// system token for neutral/unavailable states.
export function CourtAvailability({
  disponivel,
  className,
}: {
  disponivel: boolean
  className?: string
}) {
  return (
    <span
      data-slot="court-availability"
      data-available={disponivel}
      className={cn(
        'text-2xs inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 font-mono font-medium tracking-[0.12em] whitespace-nowrap uppercase',
        disponivel
          ? 'border-border text-foreground'
          : 'border-muted text-muted-foreground',
        className,
      )}
    >
      {disponivel ? (
        <>
          <span
            aria-hidden="true"
            className="bg-success size-2 shrink-0 rounded-[1px]"
          />
          Disponível
        </>
      ) : (
        <>
          <CircleSlash className="size-3 shrink-0" aria-hidden="true" />
          Indisponível
        </>
      )}
    </span>
  )
}
