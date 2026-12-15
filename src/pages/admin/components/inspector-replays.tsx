import { useState } from 'react'

import { ReplayExpiry } from '@/components/replay-expiry'
import { ReplayPlayer } from '@/components/replay-player'
import { TechnicalLabel } from '@/components/technical-label'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useReplaysByCourt } from '@/lib/api/queries'
import { formatDuration } from '@/lib/dates'
import type { ReplayStatus, ReplayView } from '@/lib/types'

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

const STATUS_REASON: Record<Exclude<ReplayStatus, 'available'>, string> = {
  pending:
    'O replay está sendo processado pelo agente de gravação. Tente novamente em alguns minutos.',
  deleted:
    'Este replay foi excluído e não está mais disponível para reprodução.',
}

// loaded when the tab opens (radix unmounts the inactive tabs), one request
// per court and page. date, time, status, validity and duration only:
// replay_metadado has no route.
export function InspectorReplays({ courtId }: { courtId: string }) {
  const [page, setPage] = useState(1)
  const [selectedReplay, setSelectedReplay] = useState<ReplayView | null>(null)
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
              className="border-border hover:bg-accent/50 flex cursor-pointer flex-col gap-1.5 border-b py-3 transition-colors"
              onClick={() => setSelectedReplay(replay)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setSelectedReplay(replay)
                }
              }}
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

      {selectedReplay && (
        <Dialog
          open={Boolean(selectedReplay)}
          onOpenChange={(open) => !open && setSelectedReplay(null)}
        >
          <DialogContent className="max-h-[calc(100svh-2rem)] max-w-2xl">
            <DialogHeader>
              <DialogTitle>Replay {selectedReplay.id.slice(-6)}</DialogTitle>
              <DialogDescription>
                {selectedReplay.court.nome} · {selectedReplay.arena.nome} ·{' '}
                {selectedReplay.city}
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              {selectedReplay.status === 'available' ? (
                <div className="space-y-4">
                  <ReplayPlayer
                    src={selectedReplay.arquivoUrl}
                    poster={selectedReplay.thumbnailUrl || undefined}
                    label={`Replay da quadra ${selectedReplay.court.nome}`}
                    className="bg-muted aspect-video w-full rounded-md"
                  />
                  <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-sm">
                    <span className="tabular-nums">
                      Duração: {formatDuration(selectedReplay.duration)}
                    </span>
                    <ReplayExpiry expiresAt={selectedReplay.expiresAt} />
                  </div>
                </div>
              ) : (
                <div className="space-y-4 py-8 text-center">
                  <TechnicalLabel className="mx-auto">
                    {STATUS_LABEL[selectedReplay.status]}
                  </TechnicalLabel>
                  <p className="text-muted-foreground">
                    {
                      STATUS_REASON[
                        selectedReplay.status as Exclude<
                          ReplayStatus,
                          'available'
                        >
                      ]
                    }
                  </p>
                </div>
              )}
            </DialogBody>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
