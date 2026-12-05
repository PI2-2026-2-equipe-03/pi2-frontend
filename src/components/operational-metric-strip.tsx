import { Skeleton } from '@/components/ui/skeleton'
import { formatIndex } from '@/lib/format-index'
import { cn } from '@/lib/utils'

export type OperationalMetric = {
  id: string
  label: string
  value: number | string
  /** unit or qualifier rendered smaller beside the number ("%", "online") */
  unit?: string
  hint?: string
}

type OperationalMetricStripProps = {
  metrics: OperationalMetric[]
  /** keeps the strip's box while the numbers are in flight */
  loading?: boolean
  /** accessible name of the group */
  label: string
  className?: string
}

// a typographic strip, not a grid of cards: the numbers sit on the page with
// hairline dividers between them. stacked below sm each metric is one row
// (label left, number right) so the strip never turns into a card stack.
export function OperationalMetricStrip({
  metrics,
  loading = false,
  label,
  className,
}: OperationalMetricStripProps) {
  return (
    <dl
      aria-label={label}
      aria-busy={loading || undefined}
      data-slot="operational-metric-strip"
      className={cn(
        'border-border divide-border flex flex-col divide-y border-y sm:flex-row sm:divide-x sm:divide-y-0',
        className,
      )}
    >
      {metrics.map((metric, index) => (
        <div
          key={metric.id}
          data-slot="operational-metric"
          className="flex min-w-0 flex-1 items-center justify-between gap-4 py-3 sm:flex-col sm:items-start sm:justify-start sm:gap-1 sm:px-5 sm:py-4 sm:first:pl-0 sm:last:pr-0"
        >
          <dt className="flex min-w-0 items-baseline gap-2 sm:flex-col sm:gap-0.5">
            <span
              aria-hidden="true"
              className="text-muted-foreground text-2xs font-mono tracking-[0.12em] tabular-nums"
            >
              {formatIndex(index + 1)}
            </span>
            <span className="text-muted-foreground text-2xs font-mono font-medium tracking-[0.12em] uppercase">
              {metric.label}
            </span>
          </dt>
          <dd className="flex flex-col items-end sm:items-start">
            {loading ? (
              <Skeleton className="h-8 w-16 sm:h-10" />
            ) : (
              <span className="font-geologica text-foreground flex items-baseline gap-1 text-3xl leading-none font-bold tabular-nums sm:text-[2.75rem]">
                {metric.value}
                {metric.unit ? (
                  <span className="text-muted-foreground font-sans text-sm font-medium">
                    {metric.unit}
                  </span>
                ) : null}
              </span>
            )}
            {metric.hint && !loading ? (
              <span className="text-muted-foreground mt-1 text-xs">
                {metric.hint}
              </span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  )
}
