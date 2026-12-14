import { type ReactNode } from 'react'

import { cn } from '@/lib/utils'

type SelectOptionMediaProps = {
  /** miniature image (32x32) on the left */
  image?: ReactNode
  /** main label (bold) */
  title: string
  /** secondary line, muted */
  description?: string
  /** trailing badge or icon (e.g., CourtAvailability) */
  trailing?: ReactNode
}

/**
 * Shared layout for rich select options: thumbnail + title + description + trailing.
 * Used by CameraStatusSelect, QuadraArenaSelect, PatrocinadorQuadraSelect.
 */
export function SelectOptionMedia({
  image,
  title,
  description,
  trailing,
}: SelectOptionMediaProps) {
  return (
    <div
      className={cn(
        'flex min-w-0 items-center gap-2.5',
        'data-[selected]:bg-accent data-[selected]:text-accent-foreground',
      )}
    >
      {image && (
        <span
          aria-hidden="true"
          className={cn(
            'size-8 shrink-0 overflow-hidden rounded-sm',
            'data-[selected]:opacity-80',
          )}
        >
          {image}
        </span>
      )}
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-medium">{title}</span>
        {description && (
          <span className="text-2xs text-muted-foreground data-[selected]:text-accent-foreground/70 truncate">
            {description}
          </span>
        )}
      </div>
      {trailing && <span className="ml-auto shrink-0">{trailing}</span>}
    </div>
  )
}
