import type { ReactNode } from 'react'

import { CourtGraphic } from '@/components/court-graphic'
import { TechnicalLabel } from '@/components/technical-label'
import { formatIndex } from '@/lib/format-index'
import { cn } from '@/lib/utils'

type EditorialPageHeaderProps = {
  /** short line above the title: the area or the screen's job ("Operação") */
  kicker: string
  /** ordinal of the section in the navigation; rendered zero-padded */
  sectionNumber?: number
  title: string
  description?: ReactNode
  /** main action. the one yellow button of the screen belongs here */
  primaryAction?: ReactNode
  secondaryAction?: ReactNode
  /** replaces the default court markings (e.g. the final art) */
  graphic?: ReactNode
  /** operational pages: no graphic, tighter rhythm */
  compact?: boolean
  className?: string
}

// editorial opening for a management screen. two columns from lg (text left,
// graphic right); below lg the graphic drops under the text and the actions
// stay right under the copy, where the thumb reaches them.
export function EditorialPageHeader({
  kicker,
  sectionNumber,
  title,
  description,
  primaryAction,
  secondaryAction,
  graphic,
  compact = false,
  className,
}: EditorialPageHeaderProps) {
  const hasActions = Boolean(primaryAction || secondaryAction)

  return (
    <header
      data-slot="editorial-page-header"
      className={cn(
        'border-border grid gap-6 border-b pb-6',
        !compact &&
          'lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-10 lg:pb-8',
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex items-baseline gap-3">
          {sectionNumber !== undefined ? (
            <span
              aria-hidden="true"
              className="font-geologica text-tg-brand-text text-2xl leading-none font-bold tabular-nums"
            >
              {formatIndex(sectionNumber)}
            </span>
          ) : null}
          <TechnicalLabel>{kicker}</TechnicalLabel>
        </div>

        <h1
          className={cn(
            'text-foreground font-bold text-balance',
            compact
              ? 'text-2xl leading-tight'
              : 'text-3xl leading-[1.15] lg:text-[2.5rem]',
          )}
        >
          {title}
        </h1>

        {description ? (
          <p className="text-muted-foreground max-w-prose text-base text-pretty">
            {description}
          </p>
        ) : null}

        {hasActions ? (
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
            {primaryAction}
            {secondaryAction}
          </div>
        ) : null}
      </div>

      {compact ? null : (
        <div
          data-slot="editorial-page-header-graphic"
          className="w-full max-w-sm self-center justify-self-start lg:max-w-none lg:justify-self-end"
        >
          {graphic ?? <CourtGraphic />}
        </div>
      )}
    </header>
  )
}
