import { useState } from 'react'

import { ReplayExpiry } from '@/components/replay-expiry'
import { TechnicalLabel } from '@/components/technical-label'
import { useReplaysByCourt } from '@/lib/api/queries'
import { formatDuration } from '@/lib/dates'
import type { ReplayStatus } from '@/lib/types'

import { formatInstant } from './inspector-format'
import {
  InspectorEmpty,
  InspectorError,
  InspectorLoading,
  InspectorPager,
} from './inspector-state'

const PAGE_SIZE = 8

const STATUS_LABEL: Record<ReplayStatus, string> = {
  available: 'Disponível',
  pending: 'Processando',
  deleted: 'Excluído',
}

// loaded when the tab opens (radix unmounts the inactive tabs), one request
// per court and page. date, time, status, validity and duration only:
// replay_metadado has no route.
export function InspectorReplays({ courtId }: { courtId: string }) {
  const [page, setPage] = useState(1)
  const query = useReplaysByCourt(courtId, { page, limit: PAGE_SIZE })

  if (query.isPending) return <InspectorLoading />
  if (query.isError) {
    return (
      <InspectorError
        title="Não foi possível carregar os replays"
        error={query.error}
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    )
  }

  const { items, pagination } = query.data
  if (items.length === 0) {
    return (
      <InspectorEmpty
        ilustracao="sem-replays"
        title="Nenhum replay gravado nesta quadra"
        origin="os replays nascem quando a botoeira ou a API grava um lance na câmera da quadra."
      />
    )
  }

  return (
    <div aria-busy={query.isFetching && query.isPlaceholderData}>
      <ul>
        {items.map((replay) => {
          const when = formatInstant(replay.recordedAt)
          return (
            <li
              key={replay.id}
              className="border-border flex flex-col gap-1.5 border-b py-3"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-foreground text-sm font-medium tabular-nums">
                  {when ? (
                    <>
                      {when.date}
                      <span className="text-muted-foreground"> às </span>
                      <span className="font-geologica font-semibold">
                        {when.time}
                      </span>
                    </>
                  ) : (
                    'Horário não informado'
                  )}
                </span>
                <TechnicalLabel>{STATUS_LABEL[replay.status]}</TechnicalLabel>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-muted-foreground text-sm tabular-nums">
                  {formatDuration(replay.duration)}
                </span>
                <ReplayExpiry expiresAt={replay.expiresAt} />
              </div>
            </li>
          )
        })}
      </ul>
      <InspectorPager
        page={page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
        disabled={query.isFetching}
      />
    </div>
  )
}
