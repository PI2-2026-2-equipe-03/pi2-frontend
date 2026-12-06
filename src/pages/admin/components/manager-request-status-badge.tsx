import { cn } from '@/lib/utils'

type ManagerRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

type ManagerRequestStatusBadgeProps = {
  status: ManagerRequestStatus
  className?: string
}

// a square mono tag like the court availability one, so it never reads as a
// round chip (chips filter, tags state). the word carries the state; the tint
// only helps. pending is the brand yellow: it is the one that asks for action
const STATUS_CONFIG: Record<
  ManagerRequestStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: 'Pendente',
    className: 'border-tg-brand-yellow bg-tg-brand-yellow/25 text-foreground',
  },
  APPROVED: {
    label: 'Aprovada',
    className: 'border-success/60 text-foreground',
  },
  REJECTED: {
    label: 'Recusada',
    className: 'border-danger/60 text-foreground',
  },
}

export function ManagerRequestStatusBadge({
  status,
  className,
}: ManagerRequestStatusBadgeProps) {
  const config = STATUS_CONFIG[status]
  return (
    <span
      data-slot="manager-request-status"
      data-status={status}
      className={cn(
        'text-2xs inline-flex items-center rounded-sm border px-2 py-1 font-mono font-medium tracking-[0.12em] whitespace-nowrap uppercase',
        config.className,
        className,
      )}
    >
      {config.label}
    </span>
  )
}
