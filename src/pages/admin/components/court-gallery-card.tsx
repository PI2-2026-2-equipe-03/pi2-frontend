import { RowIndex } from '@/components/technical-label'
import { cn } from '@/lib/utils'

import type { CourtEntry } from './court-inventory-model'
import { CourtCameras } from './court-list-item'
import { CourtPhoto } from './court-photo'
import { CourtAvailability } from './status-badges'

type CourtGalleryCardProps = {
  entry: CourtEntry
  index: number
  selected: boolean
  onSelect: (id: string) => void
}

// the gallery shows the same entities and the same states as the list: bigger
// photo, but availability and every camera stay on the tile. the court name is
// the one button and stretches over the tile.
export function CourtGalleryCard({
  entry,
  index,
  selected,
  onSelect,
}: CourtGalleryCardProps) {
  const { quadra, arena } = entry

  return (
    <li
      data-slot="court-gallery-card"
      data-selected={selected || undefined}
      className={cn(
        'border-border bg-card relative flex flex-col overflow-hidden rounded-lg border transition-colors duration-150',
        'hover:border-foreground/30 data-[selected]:border-tg-brand-blue',
        'data-[selected]:before:bg-tg-brand-blue before:absolute before:inset-x-0 before:bottom-0 before:z-10 before:h-[3px] before:bg-transparent',
        'motion-reduce:transition-none',
      )}
    >
      <div className="bg-muted aspect-[16/9] w-full overflow-hidden">
        <CourtPhoto quadra={quadra} arena={arena} />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <RowIndex value={index} />
            <CourtAvailability disponivel={quadra.disponivel} />
          </div>
          <button
            type="button"
            data-court-select=""
            aria-current={selected ? 'true' : undefined}
            onClick={() => onSelect(quadra.id)}
            className={cn(
              'text-foreground mt-2 block max-w-full truncate rounded-sm text-left text-lg font-semibold outline-none',
              'after:absolute after:inset-0 after:content-[""]',
              'focus-visible:after:ring-ring/70 focus-visible:after:ring-[3px] focus-visible:after:ring-inset',
            )}
          >
            {quadra.nome}
            <span className="sr-only">
              , {arena ? `arena ${arena.nome}` : 'arena não identificada'}.
              Abrir detalhes
            </span>
          </button>
          <p className="text-muted-foreground truncate text-sm">
            {arena?.nome ?? 'Arena não identificada'}
          </p>
        </div>
        <CourtCameras entry={entry} />
      </div>
    </li>
  )
}
