import { Check, X } from 'lucide-react'
import { useQueryState } from 'nuqs'
import { useRef, useState } from 'react'

import { EmptyState } from '@/components/empty-state'
import { FilterChips } from '@/components/filter-chips'
import { QueryErrorState } from '@/components/query-error-state'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { ListManagerRequestsParams } from '@/lib/api/manager-requests'
import {
  type ManagerRequestListItem,
  useManagerRequests,
  useReviewManagerRequest,
} from '@/lib/api/queries'
import { formatCnpj, formatCpf } from '@/lib/forms/document-masks'
import { useReturnFocus } from '@/lib/use-return-focus'

import { AdminPageHeader } from './components/admin-page-header'
import { ManagerRequestStatusBadge } from './components/manager-request-status-badge'
import { TableSkeleton } from './components/table-skeleton'

type ReviewTarget = {
  request: ManagerRequestListItem
  action: 'APPROVED' | 'REJECTED'
}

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

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: StatusFilter
  label: string
}> = [
  { value: 'PENDING', label: 'Pendentes' },
  { value: 'APPROVED', label: 'Aprovadas' },
  { value: 'REJECTED', label: 'Recusadas' },
]

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatAddress(address: ManagerRequestListItem['address']): string {
  return `${address.street}, ${address.neighborhood}, ${address.city} - ${address.state}, CEP ${address.zipCode}`
}

function ReviewButton({
  variant,
  label,
  onClick,
  disabled,
}: {
  variant: 'approve' | 'reject'
  label: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <Button
      variant={variant === 'approve' ? 'brandOutline' : 'destructive'}
      size="sm"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
    >
      {variant === 'approve' ? <Check /> : <X />}
      {label}
    </Button>
  )
}

function RequestTableRow({
  request,
  onReview,
  isProcessing,
}: {
  request: ManagerRequestListItem
  onReview: (target: ReviewTarget) => void
  isProcessing: boolean
}) {
  return (
    <TableRow>
      <TableCell className="pl-4 font-medium">{request.user.name}</TableCell>
      <TableCell className="font-mono text-sm">
        {formatCpf(request.cpf)}
      </TableCell>
      <TableCell className="font-mono text-sm">
        {request.cnpj ? formatCnpj(request.cnpj) : '-'}
      </TableCell>
      <TableCell>{request.companyName}</TableCell>
      <TableCell className="text-center">{request.courtQuantity}</TableCell>
      <TableCell className="hidden lg:table-cell">
        <span className="text-muted-foreground text-sm">
          {formatAddress(request.address)}
        </span>
      </TableCell>
      <TableCell className="text-center">
        <ManagerRequestStatusBadge status={request.status} />
      </TableCell>
      <TableCell className="pr-4 text-sm">
        {formatDate(request.createdAt)}
      </TableCell>
      <TableCell className="pr-4 text-right">
        {request.status === 'PENDING' ? (
          <div className="flex items-center justify-end gap-2">
            <ReviewButton
              variant="approve"
              label="Aprovar"
              onClick={() => onReview({ request, action: 'APPROVED' })}
              disabled={isProcessing}
            />
            <ReviewButton
              variant="reject"
              label="Recusar"
              onClick={() => onReview({ request, action: 'REJECTED' })}
              disabled={isProcessing}
            />
          </div>
        ) : (
          <span className="text-muted-foreground text-sm">
            {request.reviewedAt ? formatDate(request.reviewedAt) : '-'}
          </span>
        )}
      </TableCell>
    </TableRow>
  )
}

function RequestCard({
  request,
  onReview,
  isProcessing,
}: {
  request: ManagerRequestListItem
  onReview: (target: ReviewTarget) => void
  isProcessing: boolean
}) {
  return (
    <Card className="gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{request.user.name}</p>
          <p className="text-muted-foreground truncate text-sm">
            {request.user.email}
          </p>
        </div>
        <ManagerRequestStatusBadge status={request.status} />
      </div>
      <div className="text-muted-foreground space-y-1 text-sm">
        <p>
          <span className="text-foreground font-medium">CPF:</span>{' '}
          {formatCpf(request.cpf)}
        </p>
        {request.cnpj && (
          <p>
            <span className="text-foreground font-medium">CNPJ:</span>{' '}
            {formatCnpj(request.cnpj)}
          </p>
        )}
        <p>
          <span className="text-foreground font-medium">Empresa:</span>{' '}
          {request.companyName}
        </p>
        <p>
          <span className="text-foreground font-medium">Quadras:</span>{' '}
          {request.courtQuantity}
        </p>
        <p className="lg:hidden">
          <span className="text-foreground font-medium">Endereço:</span>{' '}
          {formatAddress(request.address)}
        </p>
        <p>
          <span className="text-foreground font-medium">Enviada em:</span>{' '}
          {formatDate(request.createdAt)}
        </p>
        {request.reviewedAt && (
          <p>
            <span className="text-foreground font-medium">Analisada em:</span>{' '}
            {formatDate(request.reviewedAt)}
          </p>
        )}
      </div>
      {request.status === 'PENDING' && (
        <div className="flex items-center gap-2 pt-1">
          <ReviewButton
            variant="approve"
            label="Aprovar"
            onClick={() => onReview({ request, action: 'APPROVED' })}
            disabled={isProcessing}
          />
          <ReviewButton
            variant="reject"
            label="Recusar"
            onClick={() => onReview({ request, action: 'REJECTED' })}
            disabled={isProcessing}
          />
        </div>
      )}
    </Card>
  )
}

function ConfirmReviewDialog({
  open,
  onOpenChange,
  target,
  onConfirm,
  isConfirming,
  onCloseAutoFocus,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  target: ReviewTarget | null
  onConfirm: () => void
  isConfirming: boolean
  onCloseAutoFocus?: (event: Event) => void
}) {
  const action = target?.action === 'APPROVED' ? 'aprovar' : 'recusar'
  const actionPast = target?.action === 'APPROVED' ? 'aprovada' : 'recusada'

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {target
              ? `${action.charAt(0).toUpperCase() + action.slice(1)} solicitação de ${target.request.user.name}?`
              : 'Confirmar análise'}
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <p>
              Esta ação é <strong>irreversível pela interface</strong>. Não
              existe funcionalidade para despromover um gestor após a aprovação.
            </p>
            <p>O solicitante será notificado por e-mail sobre a decisão.</p>
            {target?.action === 'APPROVED' && (
              <p>
                Uma vez {actionPast}, o usuário poderá acessar a área de gestão.
              </p>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isConfirming}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isConfirming}
            className={
              target?.action === 'REJECTED'
                ? 'bg-destructive hover:bg-destructive/90'
                : undefined
            }
          >
            {isConfirming ? 'Processando…' : `Confirmar ${action}`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function AdminSolicitacoes() {
  const [status, setStatus] = useQueryState<StatusFilter>('status', {
    defaultValue: DEFAULT_STATUS,
    parse: (value) => (isStatusFilter(value) ? value : DEFAULT_STATUS),
  })

  const requestsQuery = useManagerRequests({ status })
  const reviewMutation = useReviewManagerRequest()

  const [target, setTarget] = useState<ReviewTarget | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const returnFocus = useReturnFocus(titleRef)

  const isLoading = requestsQuery.isPending
  const isError = requestsQuery.isError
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
      {
        onSuccess: () => {
          setDialogOpen(false)
        },
      },
    )
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8">
      <AdminPageHeader
        titleRef={titleRef}
        title="Solicitações de gestor"
        description="Analise as solicitações de novos gestores de arena"
      />

      <FilterChips
        options={STATUS_FILTER_OPTIONS}
        value={status ?? 'PENDING'}
        onChange={(next) => void setStatus(next)}
        ariaLabel="Filtrar por status"
      />

      {isLoading ? (
        <TableSkeleton columns={9} mobileFooter="chips" />
      ) : isError ? (
        <QueryErrorState
          title="Não foi possível carregar as solicitações"
          error={requestsQuery.error}
          onRetry={() => void requestsQuery.refetch()}
          isRetrying={requestsQuery.isFetching}
        />
      ) : requests.length === 0 ? (
        <EmptyState
          ilustracao="notificacao"
          title={
            status === 'PENDING'
              ? 'Nenhuma solicitação pendente'
              : status === 'APPROVED'
                ? 'Nenhuma solicitação aprovada'
                : 'Nenhuma solicitação recusada'
          }
          description={
            status === 'PENDING'
              ? 'Novas solicitações de gestor aparecerão aqui.'
              : 'O histórico de análises aparecerá aqui.'
          }
        />
      ) : (
        <>
          <div className="bg-card hidden overflow-hidden rounded-2xl border lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Solicitante</TableHead>
                  <TableHead>CPF</TableHead>
                  <TableHead>CNPJ</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead className="text-center">Quadras</TableHead>
                  <TableHead className="hidden lg:table-cell">
                    Endereço
                  </TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead>Enviada em</TableHead>
                  <TableHead className="pr-4 text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <RequestTableRow
                    key={request.id}
                    request={request}
                    onReview={openDialog}
                    isProcessing={reviewMutation.isPending}
                  />
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {requests.map((request) => (
              <li key={request.id}>
                <RequestCard
                  request={request}
                  onReview={openDialog}
                  isProcessing={reviewMutation.isPending}
                />
              </li>
            ))}
          </ul>
        </>
      )}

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
