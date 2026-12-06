import { MapPin } from 'lucide-react'

import { RowIndex } from '@/components/technical-label'
import { cn } from '@/lib/utils'

import {
  ArenaActions,
  ArenaAgentState,
  CopyCodeButton,
} from './arena-agent-status'
import { ArenaPhoto } from './arena-photo'
import type { ArenaItemProps } from './arena-list-item'

type ArenaCardProps = ArenaItemProps & {
  // the gallery is a card at every width; the list only shows it below lg
  tile: boolean
}

// narrow list item and gallery tile: same entity and same states as the row
export function ArenaGalleryCard({
  index,
  showAgent,
  agentInfo,
  tile,
  ...actions
}: ArenaCardProps) {
  const { arena } = actions

  return (
    <li
      data-testid="arena-agent-card"
      data-slot="arena-gallery-card"
      className={cn(
        'border-border bg-card flex flex-col overflow-hidden rounded-lg border',
        !tile && 'lg:hidden',
      )}
    >
      <div
        className={cn(
          'bg-muted w-full overflow-hidden',
          tile ? 'aspect-[16/9]' : 'aspect-[21/9]',
        )}
      >
        <ArenaPhoto arena={arena} />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <RowIndex value={index} />
          <CopyCodeButton code={arena.codigo} />
        </div>
        <div className="min-w-0">
          <p className="text-foreground text-lg font-semibold break-words">
            {arena.nome}
          </p>
          <p className="text-muted-foreground flex items-start gap-1 text-sm">
            <MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span className="break-words">
              {arena.endereco}
              {arena.endereco && arena.cidade ? ' · ' : ''}
              {arena.cidade}
            </span>
          </p>
        </div>
        {showAgent ? <ArenaAgentState info={agentInfo} /> : null}
        <ArenaActions {...actions} />
      </div>
    </li>
  )
}
