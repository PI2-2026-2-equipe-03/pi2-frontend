import { CircleAlert, Info, TriangleAlert } from 'lucide-react'
import * as React from 'react'

import { cn } from '@/lib/utils'

type NoticeTone = 'info' | 'warning' | 'danger'

type NoticeProps = {
  tone: NoticeTone
  children: React.ReactNode
  icon?: React.ReactNode
  role?: 'note' | 'alert'
  className?: string
}

const TONE_ICONS = {
  info: Info,
  warning: TriangleAlert,
  danger: CircleAlert,
} as const satisfies Record<NoticeTone, typeof Info>

const TONE_CLASSES = {
  info: 'border-info-strong bg-info/15 text-foreground',
  warning: 'border-warning-strong bg-warning/15 text-foreground',
  danger: 'border-destructive bg-destructive/15 text-destructive-foreground',
} as const satisfies Record<NoticeTone, string>

export function Notice({
  tone,
  children,
  icon,
  role = 'note',
  className,
}: NoticeProps) {
  const Icon = TONE_ICONS[tone]

  return (
    <p
      role={role}
      className={cn(
        'flex items-start gap-2 rounded-sm border-l-4 p-3 text-sm font-medium',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {icon ?? <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
      <span>{children}</span>
    </p>
  )
}
