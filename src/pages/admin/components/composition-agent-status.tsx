import { CircleCheck, Clock, Link2Off, TriangleAlert } from 'lucide-react'

import type { CompositionView } from '@/lib/types'
import { cn } from '@/lib/utils'

import { describeAgentStatus } from './composition-format'

const ICONS = {
  neutral: Clock,
  success: CircleCheck,
  warning: TriangleAlert,
} as const

const ICON_TONE = {
  neutral: 'text-muted-foreground',
  success: 'text-success',
  warning: 'text-warning-strong',
} as const

type Props = { composition: CompositionView; className?: string }

// text stays in the foreground color (contrast); only the icon carries the tone
export function CompositionAgentStatus({ composition, className }: Props) {
  const status = describeAgentStatus(composition)
  const Icon =
    composition.agentLastSeenAt === null && !composition.inherited
      ? Link2Off
      : ICONS[status.tone]

  return (
    <p
      role="status"
      className={cn(
        'text-foreground flex items-start gap-2 text-sm text-pretty',
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn('mt-0.5 size-4 shrink-0', ICON_TONE[status.tone])}
      />
      <span>{status.text}</span>
    </p>
  )
}
