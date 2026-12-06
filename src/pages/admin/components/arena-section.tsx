import type { ReactNode } from 'react'

import { TechnicalLabel } from '@/components/technical-label'
import { formatIndex } from '@/lib/format-index'

import type { ArenaGroup } from './court-inventory-model'

type ArenaSectionProps = {
  group: ArenaGroup
  /** the court rows (list) or tiles (gallery) of this arena */
  children: ReactNode
}

// one arena and its courts. the head is a rule with the arena name, its city
// and a count: grouping is how a manager tells apart the "Quadra 01" that
// every arena has.
export function ArenaSection({ group, children }: ArenaSectionProps) {
  const name = group.arena?.nome ?? 'Arena não identificada'
  const count = group.entries.length
  const headingId = `arena-${group.key}`

  return (
    <section aria-labelledby={headingId} data-slot="arena-section">
      <header className="border-foreground/70 flex items-baseline gap-3 border-b pb-2">
        <h3
          id={headingId}
          className="text-foreground min-w-0 truncate text-lg font-semibold"
        >
          {name}
        </h3>
        {group.arena?.cidade ? (
          <TechnicalLabel className="shrink-0">
            {group.arena.cidade}
          </TechnicalLabel>
        ) : null}
        <span
          aria-hidden="true"
          className="bg-border h-px flex-1 self-center"
        />
        <span className="text-tg-brand-text shrink-0 text-sm">
          <span className="font-geologica font-bold tabular-nums">
            {formatIndex(count)}
          </span>{' '}
          {count === 1 ? 'quadra' : 'quadras'}
        </span>
      </header>
      {children}
    </section>
  )
}
