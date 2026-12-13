import { CheckCheck, Filter } from 'lucide-react'
import { useQueryState } from 'nuqs'
import { useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { EditorialPageHeader } from '@/components/editorial-page-header'
import { EmptyState } from '@/components/empty-state'
import { FilterChips } from '@/components/filter-chips'
import {
  ADMIN_NAV_ITEMS,
  sectionNumberFor,
} from '@/components/navigation/nav-items'
import { QueryErrorState } from '@/components/query-error-state'
import { SectionLoader } from '@/components/section-loader'
import { Skeleton } from '@/components/ui/skeleton'
import type { ListManagerRequestsParams } from '@/lib/api/manager-requests'
import {
  useCurrentUser,
  useManagerRequests,
  useReviewManagerRequest,
} from '@/lib/api/queries'
import { useReturnFocus } from '@/lib/use-return-focus'

import {
  ConfirmReviewDialog,
  type ReviewTarget,
} from './components/confirm-review-dialog'
import { RequestQueueItem } from './components/request-queue-item'
import { countByStatus } from './components/request-queue-model'
import { RequestsOverviewStrip } from './components/requests-overview-strip'

type StatusFilter = NonNullable<ListManagerRequestsParams['status']>

const STATUS_VALUES: readonly StatusFilter[] = [
  'PENDING',
  'APPROVED',
  'REJECTED',
]
const DEFAULT_STATUS: StatusFilter = 'PENDING'

function isStatusFilter(value: string): value is StatusFilter {
  return (STATUS_VALUES as readonly string[]).includes(value)
}

const STATUS_LABELS: Record<StatusFilter, string> = {
  PENDING: 'Pendentes',
  APPROVED: 'Aprovadas',
  REJECTED: 'Recusadas',
}

function QueueSkeleton() {
  return (
    <div role="status" aria-busy="true" className="relative">
      <span className="sr-only">Carregando solicitações…</span>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-16 z-10 flex justify-center"
      >
        <SectionLoader />
      </div>
      <div aria-hidden="true" className="flex flex-col gap-3">
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className="border-border flex h-[15rem] flex-col gap-4 rounded-lg border p-5 sm:h-[13rem]"
          >
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  )
}

// moderation queue (ADM only, gated by RequireRole in the router and by the
// backend). a work queue, not an inventory: it answers "what is left to decide"
export function AdminSolicitacoes() {
  const { data: currentUser } = useCurrentUser()
  const location = useLocation()
  const sectionNumber = sectionNumberFor(
    location.pathname,
    ADMIN_NAV_ITEMS,
    currentUser?.role,
  )

  const [status, setStatus] = useQueryState<StatusFilter>('status', {
    defaultValue: DEFAULT_STATUS,
    parse: (value) => (isStatusFilter(value) ? value : DEFAULT_STATUS),
  })

  const requestsQuery = useManagerRequests({ status })
  // unfiltered: feeds the panorama and the chip counts, so neither moves with
  // the chip. GET /manager-requests takes `status` only, no search or paging
  const allQuery = useManagerRequests({})
  const reviewMutation = useReviewManagerRequest()
  const counts = allQuery.isSuccess ? countByStatus(allQuery.data) : null

  const [target, setTarget] = useState<ReviewTarget | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const queueRef = useRef<HTMLElement>(null)
  const returnFocus = useReturnFocus(queueRef)

  const requests = requestsQuery.data ?? []

  function openDialog(next: ReviewTarget) {
    returnFocus.capture()
    setTarget(next)
    setDialogOpen(true)
  }

  function handleConfirm() {
    if (!target) return
    reviewMutation.mutate(
      { id: target.request.id, body: { status: target.action } },
      { onSuccess: () => setDialogOpen(false) },
    )
  }

  const chipOptions = STATUS_VALUES.map((value) => ({
    value,
    label: counts
      ? `${STATUS_LABELS[value]} · ${counts[value]}`
      : STATUS_LABELS[value],
  }))

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <EditorialPageHeader
        compact
        kicker="Acesso · Solicitações"
        sectionNumber={sectionNumber}
        title="O que falta decidir"
        description="Quem pediu para virar gestor de arena e ainda espera uma resposta. Aprovar libera a área de gestão."
      />

      <RequestsOverviewStrip counts={counts} loading={allQuery.isPending} />

      <section
        ref={queueRef}
        tabIndex={-1}
        aria-labelledby="fila-titulo"
        className="flex scroll-mt-20 flex-col gap-6 outline-none"
      >
        <h2 id="fila-titulo" className="sr-only">
          Fila de solicitações
        </h2>

        <FilterChips
          options={chipOptions}
          value={status ?? DEFAULT_STATUS}
          onChange={(next) => void setStatus(next)}
          ariaLabel="Filtrar por status"
        />

        {requestsQuery.isPending ? (
          <QueueSkeleton />
        ) : requestsQuery.isError ? (
          <QueryErrorState
            title="Não foi possível carregar as solicitações"
            error={requestsQuery.error}
            onRetry={() => void requestsQuery.refetch()}
            isRetrying={requestsQuery.isFetching}
          />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={status === 'PENDING' ? CheckCheck : Filter}
            title={
              status === 'PENDING'
                ? 'Nada para decidir'
                : status === 'APPROVED'
                  ? 'Nenhuma solicitação aprovada'
                  : 'Nenhuma solicitação recusada'
            }
            description={
              status === 'PENDING'
                ? 'A fila está em dia. Novas solicitações de gestor aparecem aqui.'
                : 'O histórico de análises aparece aqui.'
            }
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {requests.map((request, position) => (
              <RequestQueueItem
                key={request.id}
                request={request}
                index={position + 1}
                onReview={openDialog}
                isProcessing={reviewMutation.isPending}
              />
            ))}
          </ul>
        )}
      </section>

      <ConfirmReviewDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        target={target}
        onConfirm={handleConfirm}
        isConfirming={reviewMutation.isPending}
        onCloseAutoFocus={returnFocus.restore}
      />
    </div>
  )
}
