import { RepetecoLoader } from '@/components/repeteco-loader'
import { TechnicalLabel } from '@/components/technical-label'
import { Skeleton } from '@/components/ui/skeleton'
import { formatIndex } from '@/lib/format-index'
import type { Arena } from '@/lib/types'
import { cn } from '@/lib/utils'

import type { ArenaActionHandlers, DialogKind } from './arena-agent-status'
import { ArenaGalleryCard } from './arena-gallery-card'
import { groupByCity, type ArenaEntry } from './arena-inventory-model'
import { ArenaListItem } from './arena-list-item'

export type InventoryView = 'lista' | 'galeria'

type ArenaInventoryProps = {
  view: InventoryView
  entries: ArenaEntry[]
  showAgent: boolean
  manageTokens: boolean
  /** index of the first entry of the page, so the numbering follows the pages */
  offset: number
  onToken: (arena: Arena, kind: DialogKind) => void
  onEdit: (arena: Arena) => void
  onDelete: (arena: Arena) => void
}

// arenas of the page, grouped by city. the head is a rule with the city and a
// count, the way the court inventory groups by arena
export function ArenaInventory({
  view,
  entries,
  showAgent,
  manageTokens,
  offset,
  onToken,
  onEdit,
  onDelete,
}: ArenaInventoryProps) {
  const groups = groupByCity(entries)
  let position = offset

  return (
    <div className="flex flex-col gap-8">
      {groups.map((group) => {
        const headingId = `cidade-${group.city.replace(/\W+/g, '-')}`
        return (
          <section key={group.city} aria-labelledby={headingId}>
            <header className="border-foreground/70 flex items-baseline gap-3 border-b pb-2">
              <h3
                id={headingId}
                className="text-foreground min-w-0 truncate text-lg font-semibold"
              >
                {group.city}
              </h3>
              <span
                aria-hidden="true"
                className="bg-border h-px flex-1 self-center"
              />
              <TechnicalLabel tone="brand" className="shrink-0">
                <span className="font-geologica text-sm font-bold">
                  {formatIndex(group.entries.length)}
                </span>{' '}
                {group.entries.length === 1 ? 'arena' : 'arenas'}
              </TechnicalLabel>
            </header>
            <ul
              className={cn(
                view === 'galeria'
                  ? 'grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2'
                  : 'flex flex-col gap-3 pt-3 lg:block lg:gap-0 lg:pt-0',
              )}
            >
              {group.entries.map(({ arena, agentInfo }) => {
                position += 1
                const handlers: ArenaActionHandlers = {
                  agent:
                    agentInfo.state === 'ready' ? agentInfo.agent : undefined,
                  manageTokens,
                  onToken: (kind) => onToken(arena, kind),
                  onEdit: () => onEdit(arena),
                  onDelete: () => onDelete(arena),
                }
                const common = {
                  arena,
                  agentInfo,
                  showAgent,
                  index: position,
                  ...handlers,
                }
                return view === 'galeria' ? (
                  <ArenaGalleryCard key={arena.id} {...common} tile />
                ) : (
                  <ArenaEntryPair key={arena.id} {...common} />
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

// list view: row at lg and up, card below. both exist in the DOM and css picks
function ArenaEntryPair(props: React.ComponentProps<typeof ArenaListItem>) {
  return (
    <>
      <ArenaListItem {...props} />
      <ArenaGalleryCard {...props} tile={false} />
    </>
  )
}

// keeps the shape of the grouped list so the page does not jump
export function ArenaInventorySkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="relative flex flex-col gap-8"
    >
      <span className="sr-only">Carregando arenas…</span>
      <div
        aria-hidden="true"
        className="text-tg-brand-text pointer-events-none absolute inset-x-0 top-24 z-10 flex justify-center"
      >
        <span className="bg-card border-border rounded-full border p-2 shadow-sm">
          <RepetecoLoader label="" className="size-6" />
        </span>
      </div>
      {[3, 2].map((rows, group) => (
        <div key={group} aria-hidden="true">
          <div className="border-border flex h-[1.875rem] items-baseline gap-3 border-b pb-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="ml-auto h-4 w-16" />
          </div>
          {Array.from({ length: rows }, (_, row) => (
            <div
              key={row}
              className="border-border grid h-[7.5rem] grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-x-3 border-b pl-3"
            >
              <Skeleton className="h-3 w-5" />
              <Skeleton className="size-14 rounded-md" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
