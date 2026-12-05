import { RepetecoLoader } from '@/components/repeteco-loader'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

type TableSkeletonProps = {
  columns: number
  rows?: number
  // the admin tables are cards below lg: the second line of each card
  mobileFooter: 'camera' | 'chips'
  // table rows are as tall as their tallest cell: a 32px button, a 40px logo
  rowClassName?: string
}

// same size as the real table (41px header, rows as tall as the data ones), so
// the page does not jump on load. below lg the real screen is a list of cards,
// and the skeleton follows it instead of drawing a table that never shows.
export function TableSkeleton({
  columns,
  rows = 5,
  mobileFooter,
  rowClassName = 'h-[3.0625rem]',
}: TableSkeletonProps) {
  return (
    <div role="status" aria-busy="true" className="relative">
      <span className="sr-only">Carregando…</span>

      {/* the brand loader rides over the placeholder: the box keeps its size,
          so the page still does not jump when the data lands */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center"
      >
        <span className="bg-card text-tg-brand-text border-border rounded-full border p-2 shadow-sm">
          <RepetecoLoader label="" className="size-6" />
        </span>
      </div>

      <div className="bg-card hidden overflow-hidden rounded-2xl border lg:block">
        <div className="flex h-[2.5625rem] items-center border-b px-4">
          <Skeleton className="h-4 w-1/3" />
        </div>
        {Array.from({ length: rows }, (_, row) => (
          <div
            key={row}
            className={cn(
              'flex items-center gap-6 border-b px-4 last:border-b-0',
              rowClassName,
            )}
          >
            {Array.from({ length: columns }, (_, col) => (
              <Skeleton
                key={col}
                className={
                  col === columns - 1 ? 'size-8 shrink-0' : 'h-4 flex-1'
                }
              />
            ))}
          </div>
        ))}
      </div>

      <ul className="flex flex-col gap-3 lg:hidden">
        {Array.from({ length: Math.min(rows, 3) }, (_, row) => (
          <li key={row}>
            <Card className="gap-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-0">
                  <div className="flex h-6 items-center">
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                  <div className="flex h-5 items-center">
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
                <Skeleton className="size-touch-min dense:size-8 rounded-md" />
              </div>
              {mobileFooter === 'camera' ? (
                <div className="h-touch-min dense:h-8 flex items-center">
                  <Skeleton className="h-4 w-2/5" />
                </div>
              ) : (
                <div className="flex h-[1.625rem] items-center">
                  <Skeleton className="h-4 w-1/4" />
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}
