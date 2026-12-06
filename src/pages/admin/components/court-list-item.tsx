import { ChevronRight, Video, VideoOff } from 'lucide-react'

import { CameraStatusLabel } from '@/components/camera-status-label'
import { RowIndex, TechnicalCode } from '@/components/technical-label'
import { cn } from '@/lib/utils'

import type { CourtEntry } from './court-inventory-model'
import { CourtPhoto } from './court-photo'
import { CourtAvailability } from './status-badges'

type CourtListItemProps = {
  entry: CourtEntry
  /** position in the visible list. presentation only: it is not a key */
  index: number
  selected: boolean
  onSelect: (id: string) => void
}

// every camera of the court, none summarised away: the schema is 1:N
export function CourtCameras({ entry }: { entry: CourtEntry }) {
  if (entry.cameras.length === 0) {
    return (
      <span className="text-muted-foreground inline-flex items-center gap-1.5 text-sm">
        <VideoOff aria-hidden="true" className="size-4 shrink-0" />
        Sem câmera vinculada
      </span>
    )
  }

  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
      {entry.cameras.map((camera) => (
        <li key={camera.id} className="flex min-w-0 items-center gap-2">
          <Video
            aria-hidden="true"
            className="text-muted-foreground size-3.5 shrink-0"
          />
          <TechnicalCode>{camera.identificador}</TechnicalCode>
          <CameraStatusLabel status={camera.status} />
        </li>
      ))}
    </ul>
  )
}

// one court in the inventory. the court name is the button and stretches over
// the whole row (its ::after), so the row is one 44px+ target and there is no
// button nested in a button. nothing here depends on hover.
export function CourtListItem({
  entry,
  index,
  selected,
  onSelect,
}: CourtListItemProps) {
  const { quadra, arena } = entry

  return (
    <li
      data-slot="court-list-item"
      data-selected={selected || undefined}
      className={cn(
        'border-border relative grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b py-3 pr-2 pl-3 transition-colors duration-150',
        'hover:bg-accent/60 data-[selected]:bg-accent',
        'data-[selected]:before:bg-tg-brand-blue before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-transparent',
        'motion-reduce:transition-none',
      )}
    >
      <RowIndex value={index} className="w-5 text-right" />
      <div className="bg-muted size-14 shrink-0 overflow-hidden rounded-md">
        <CourtPhoto quadra={quadra} arena={arena} />
      </div>
      <div className="min-w-0">
        <button
          type="button"
          data-court-select=""
          aria-current={selected ? 'true' : undefined}
          onClick={() => onSelect(quadra.id)}
          className={cn(
            'text-foreground block max-w-full truncate rounded-sm text-left text-base font-semibold outline-none',
            'after:absolute after:inset-0 after:content-[""]',
            'focus-visible:after:ring-ring/70 focus-visible:after:ring-[3px] focus-visible:after:ring-inset',
          )}
        >
          {quadra.nome}
          <span className="sr-only">
            , {arena ? `arena ${arena.nome}` : 'arena não identificada'}. Abrir
            detalhes
          </span>
        </button>
        <p className="text-muted-foreground truncate text-sm">
          {arena?.nome ?? 'Arena não identificada'}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <CourtAvailability disponivel={quadra.disponivel} />
        <ChevronRight
          aria-hidden="true"
          className="text-muted-foreground hidden size-4 sm:block"
        />
      </div>
      <div className="col-start-3 col-end-5 min-w-0">
        <CourtCameras entry={entry} />
      </div>
    </li>
  )
}
