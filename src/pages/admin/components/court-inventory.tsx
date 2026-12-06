import type { KeyboardEvent } from 'react'

import { RepetecoLoader } from '@/components/repeteco-loader'
import { Skeleton } from '@/components/ui/skeleton'

import { ArenaSection } from './arena-section'
import { CourtGalleryCard } from './court-gallery-card'
import type { ArenaGroup } from './court-inventory-model'
import { CourtListItem } from './court-list-item'

export type InventoryView = 'lista' | 'galeria'

type CourtInventoryProps = {
  view: InventoryView
  groups: ArenaGroup[]
  selectedId: string | null
  onSelect: (id: string) => void
}

// up/down move between the court buttons, so a keyboard user does not have to
// tab through every row to reach the one they want. tab still works as usual.
function handleArrowKeys(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const target = event.target
  if (
    !(target instanceof HTMLElement) ||
    !target.hasAttribute('data-court-select')
  )
    return

  const buttons = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>('[data-court-select]'),
  )
  const next = buttons.indexOf(target) + (event.key === 'ArrowDown' ? 1 : -1)
  const destination = buttons[next]
  if (!destination) return
  event.preventDefault()
  destination.focus()
}

export function CourtInventory({
  view,
  groups,
  selectedId,
  onSelect,
}: CourtInventoryProps) {
  // the index is the position in what is on screen, across groups
  let position = 0

  return (
    <div className="flex flex-col gap-8" onKeyDown={handleArrowKeys}>
      {groups.map((group) => (
        <ArenaSection key={group.key} group={group}>
          <ul
            className={
              view === 'galeria'
                ? 'grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2'
                : undefined
            }
          >
            {group.entries.map((entry) => {
              position += 1
              const Item = view === 'galeria' ? CourtGalleryCard : CourtListItem
              return (
                <Item
                  key={entry.quadra.id}
                  entry={entry}
                  index={position}
                  selected={entry.quadra.id === selectedId}
                  onSelect={onSelect}
                />
              )
            })}
          </ul>
        </ArenaSection>
      ))}
    </div>
  )
}

// keeps the shape of the grouped list: a group head and rows of the real
// height, so the page does not jump when the data lands
export function CourtInventorySkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="relative flex flex-col gap-8"
    >
      <span className="sr-only">Carregando quadras…</span>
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
              className="border-border grid h-[6.0625rem] grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-3 border-b pl-3"
            >
              <Skeleton className="h-3 w-5" />
              <Skeleton className="size-14 rounded-md" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="h-6 w-24 rounded-sm" />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
