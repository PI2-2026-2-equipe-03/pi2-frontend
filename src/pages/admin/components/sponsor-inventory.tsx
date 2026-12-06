import { RepetecoLoader } from '@/components/repeteco-loader'
import { TechnicalLabel } from '@/components/technical-label'
import { Skeleton } from '@/components/ui/skeleton'
import type { Id, PatrocinadorView, Quadra } from '@/lib/types'

import { SPONSOR_ROW_GRID, SponsorListItem } from './sponsor-list-item'

type SponsorInventoryProps = {
  sponsors: PatrocinadorView[]
  courts: ReadonlyMap<Id, Quadra>
  onDelete: (sponsor: PatrocinadorView) => void
}

// the column heads only exist from lg, where the rows are a table in all but
// name; below it each card labels its own fields
export function SponsorInventory({
  sponsors,
  courts,
  onDelete,
}: SponsorInventoryProps) {
  return (
    <div>
      <div
        aria-hidden="true"
        className={`border-foreground/70 hidden gap-x-3 border-b pr-2 pb-2 pl-3 lg:grid ${SPONSOR_ROW_GRID}`}
      >
        <span className="w-5" />
        <span className="w-12" />
        <TechnicalLabel>Patrocinador</TechnicalLabel>
        <TechnicalLabel className="text-right">Selo</TechnicalLabel>
        <TechnicalLabel className="text-right">Valor</TechnicalLabel>
        <TechnicalLabel>Quadras vinculadas</TechnicalLabel>
        <span className="w-11" />
      </div>
      <ul className="flex flex-col gap-3 lg:block lg:gap-0">
        {sponsors.map((sponsor, position) => (
          <SponsorListItem
            key={sponsor.id}
            sponsor={sponsor}
            courts={courts}
            index={position + 1}
            onDelete={onDelete}
          />
        ))}
      </ul>
    </div>
  )
}

// keeps the shape of the list so the page does not jump
export function SponsorInventorySkeleton() {
  return (
    <div role="status" aria-busy="true" className="relative">
      <span className="sr-only">Carregando patrocinadores…</span>
      <div
        aria-hidden="true"
        className="text-tg-brand-text pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center"
      >
        <span className="bg-card border-border rounded-full border p-2 shadow-sm">
          <RepetecoLoader label="" className="size-6" />
        </span>
      </div>
      <div aria-hidden="true" className="flex flex-col gap-3 lg:gap-0">
        {Array.from({ length: 4 }, (_, row) => (
          <div
            key={row}
            className="border-border grid h-[10.5rem] grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 rounded-lg border p-4 lg:h-[5.25rem] lg:rounded-none lg:border-0 lg:border-b"
          >
            <Skeleton className="size-12 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
