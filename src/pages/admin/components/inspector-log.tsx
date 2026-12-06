import { CircleAlert, CircleCheck } from 'lucide-react'
import { useState } from 'react'

import { TechnicalLabel } from '@/components/technical-label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useRecordingLogsByCourt } from '@/lib/api/queries'
import type { RecordingLog } from '@/lib/types'
import { cn } from '@/lib/utils'

import type { CourtEntry } from './court-inventory-model'
import { formatInstant } from './inspector-format'
import {
  InspectorEmpty,
  InspectorError,
  InspectorLoading,
  InspectorPager,
} from './inspector-state'

const PAGE_SIZE = 10

const ORIGIN_LABEL: Record<RecordingLog['origem'], string> = {
  botoeira: 'Botoeira',
  api: 'API',
}

type ResultFilter = 'todos' | 'falha'

// recording attempts of the court, newest as the api returns them. loaded
// when the tab opens. success or failure is the glyph plus the word.
export function InspectorLog({ entry }: { entry: CourtEntry }) {
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<ResultFilter>('todos')
  const query = useRecordingLogsByCourt(entry.quadra.id, {
    page,
    limit: PAGE_SIZE,
    ...(result === 'falha' ? { resultado: 'falha' as const } : {}),
  })

  const cameraName = new Map(
    entry.cameras.map((camera) => [camera.id, camera.identificador]),
  )

  const filter = (
    <ToggleGroup
      type="single"
      value={result}
      onValueChange={(next) => {
        if (!next) return
        setResult(next as ResultFilter)
        setPage(1)
      }}
      aria-label="Filtrar registros pelo resultado"
      className="mb-3"
    >
      <ToggleGroupItem value="todos">Todos</ToggleGroupItem>
      <ToggleGroupItem value="falha">Só falhas</ToggleGroupItem>
    </ToggleGroup>
  )

  if (query.isPending) return <InspectorLoading />
  if (query.isError) {
    return (
      <InspectorError
        title="Não foi possível carregar o histórico"
        error={query.error}
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    )
  }

  const { items, pagination } = query.data
  if (items.length === 0 && result === 'todos') {
    return (
      <InspectorEmpty
        ilustracao="busca-vazia"
        title="Nenhuma tentativa de gravação registrada"
        origin="cada gravação pedida pela botoeira ou pela API, com sucesso ou falha, vira um registro. Esta quadra ainda não tem nenhum."
      />
    )
  }

  return (
    <div aria-busy={query.isFetching && query.isPlaceholderData}>
      {filter}
      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          Nenhuma falha registrada nesta quadra.
        </p>
      ) : (
        <ul>
          {items.map((log) => {
            const when = formatInstant(log.criadoEm)
            const failed = log.resultado === 'falha'
            const Icon = failed ? CircleAlert : CircleCheck
            return (
              <li
                key={log.id}
                className="border-border flex flex-col gap-1 border-b py-3"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-foreground inline-flex items-center gap-1.5 text-sm font-medium">
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        'size-4 shrink-0 self-center',
                        failed ? 'text-danger' : 'text-success',
                      )}
                    />
                    {failed ? 'Falha' : 'Sucesso'}
                  </span>
                  <span className="text-muted-foreground text-sm tabular-nums">
                    {when ? `${when.date} ${when.time}` : '—'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-3">
                  <TechnicalLabel>{ORIGIN_LABEL[log.origem]}</TechnicalLabel>
                  {log.idCamera ? (
                    <TechnicalLabel>
                      {cameraName.get(log.idCamera) ?? 'câmera removida'}
                    </TechnicalLabel>
                  ) : null}
                </div>
                {log.erroMensagem ? (
                  <p className="text-foreground text-sm text-pretty">
                    {log.erroMensagem}
                  </p>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
      <InspectorPager
        page={page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
        disabled={query.isFetching}
      />
    </div>
  )
}
