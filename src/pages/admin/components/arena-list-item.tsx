import { MapPin } from 'lucide-react'

import { RowIndex } from '@/components/technical-label'
import type { Arena } from '@/lib/types'

import {
  type AgentInfo,
  type ArenaActionHandlers,
  ArenaActions,
  ArenaAgentState,
  CopyCodeButton,
} from './arena-agent-status'
import { ArenaPhoto } from './arena-photo'

export type ArenaItemProps = ArenaActionHandlers & {
  arena: Arena
  agentInfo: AgentInfo
  showAgent: boolean
  /** position in the visible list. presentation only: it is not a key */
  index: number
}

// desktop row (lg and up); below that the same arena renders as a card. the
// token value never reaches this component: only the agent's dates do
export function ArenaListItem({
  index,
  showAgent,
  agentInfo,
  ...actions
}: ArenaItemProps) {
  const { arena } = actions

  return (
    <li
      data-testid="arena-agent-row"
      data-slot="arena-list-item"
      className="border-border hover:bg-accent/40 hidden grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 border-b py-3 pr-2 pl-3 transition-colors duration-150 motion-reduce:transition-none lg:grid"
    >
      <RowIndex value={index} className="w-5 text-right" />
      <div className="bg-muted size-14 shrink-0 overflow-hidden rounded-md">
        <ArenaPhoto arena={arena} />
      </div>
      <div className="min-w-0">
        <p className="text-foreground text-base font-semibold break-words">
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
      <CopyCodeButton code={arena.codigo} />
      <div className="col-start-3 col-end-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        {showAgent ? <ArenaAgentState info={agentInfo} /> : <span />}
        <ArenaActions {...actions} />
      </div>
    </li>
  )
}
