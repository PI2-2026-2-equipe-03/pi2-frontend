import { Check, MapPin, X } from 'lucide-react'
import type { ReactNode } from 'react'

import {
  RowIndex,
  TechnicalCode,
  TechnicalLabel,
} from '@/components/technical-label'
import { Button } from '@/components/ui/button'
import type { ManagerRequestListItem } from '@/lib/api/queries'
import { formatCnpj, formatCpf } from '@/lib/forms/document-masks'
import { cn } from '@/lib/utils'

import type { ReviewTarget } from './confirm-review-dialog'
import { formatInstant } from './inspector-format'
import { ManagerRequestStatusBadge } from './manager-request-status-badge'
import { formatAddress, isOpen } from './request-queue-model'

type RequestQueueItemProps = {
  request: ManagerRequestListItem
  /** position in the visible list. presentation only: it is not a key */
  index: number
  onReview: (target: ReviewTarget) => void
  isProcessing: boolean
}

function Instant({ iso }: { iso: string }) {
  const instant = formatInstant(iso)
  if (!instant) return <span>-</span>
  return (
    <time dateTime={iso} className="tabular-nums">
      {instant.date} · {instant.time}
    </time>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt>
        <TechnicalLabel>{label}</TechnicalLabel>
      </dt>
      <dd className="text-foreground text-sm break-words">{children}</dd>
    </div>
  )
}

// the open request is the work: a bordered card with the applicant's data and
// both decisions in reach. a decided one is history: a quiet ruled row, no
// action, the decision date where the buttons were
export function RequestQueueItem({
  request,
  index,
  onReview,
  isProcessing,
}: RequestQueueItemProps) {
  const open = isOpen(request)
  const { user } = request

  return (
    <li
      data-slot="request-queue-item"
      data-open={open || undefined}
      className={cn(
        'flex flex-col gap-4',
        open
          ? 'border-border bg-card rounded-lg border p-4 sm:p-5'
          : 'border-border border-b py-4 lg:px-3',
      )}
    >
      <div className="flex items-start gap-3">
        <RowIndex value={index} className="w-5 pt-1.5 text-right" />
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              'text-foreground font-semibold break-words',
              open ? 'text-lg' : 'text-base',
            )}
          >
            {user.name}
          </p>
          <p className="text-muted-foreground text-sm break-all">
            {user.email}
          </p>
        </div>
        <ManagerRequestStatusBadge status={request.status} />
      </div>

      <dl
        className={cn(
          'grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4',
          open ? 'pl-8' : 'pl-8 opacity-90',
        )}
      >
        <Field label="Empresa">{request.companyName}</Field>
        <Field label="Quadras previstas">{request.courtQuantity}</Field>
        <Field label="CPF">
          <TechnicalCode>{formatCpf(request.cpf)}</TechnicalCode>
        </Field>
        <Field label="CNPJ">
          {request.cnpj ? (
            <TechnicalCode>{formatCnpj(request.cnpj)}</TechnicalCode>
          ) : (
            <span className="text-muted-foreground">Não informado</span>
          )}
        </Field>
      </dl>

      <p className="text-muted-foreground flex items-start gap-1 pl-8 text-sm">
        <MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        <span className="break-words">
          {formatAddress(request.address)}, CEP {request.address.zipCode}
        </span>
      </p>

      <div className="border-border flex flex-col gap-3 border-t pt-3 pl-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground text-sm">
          Enviada em <Instant iso={request.createdAt} />
          {request.reviewedAt ? (
            <>
              {' '}
              · analisada em <Instant iso={request.reviewedAt} />
            </>
          ) : null}
        </p>
        {open ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="destructive"
              onClick={() => onReview({ request, action: 'REJECTED' })}
              disabled={isProcessing}
              aria-label={`Recusar solicitação de ${user.name}`}
            >
              <X />
              Recusar
            </Button>
            <Button
              type="button"
              variant="brandOutline"
              onClick={() => onReview({ request, action: 'APPROVED' })}
              disabled={isProcessing}
              aria-label={`Aprovar solicitação de ${user.name}`}
            >
              <Check />
              Aprovar
            </Button>
          </div>
        ) : null}
      </div>
    </li>
  )
}
