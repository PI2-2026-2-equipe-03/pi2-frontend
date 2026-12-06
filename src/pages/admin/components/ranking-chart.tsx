import { motion } from 'framer-motion'
import { useMemo } from 'react'

import { RowIndex, TechnicalLabel } from '@/components/technical-label'
import { Skeleton } from '@/components/ui/skeleton'
import { motionTokens, useMotionSafe } from '@/lib/motion'

type RankingItem = {
  id: string
  label: string
  value: number
}

type RankingChartProps = {
  title: string
  description: string
  emptyMessage: string
  items: readonly RankingItem[]
  formatValue: (value: number) => string
}

// a ranked list on the page, not a card: hairline top rule, index, name,
// value and a thin bar proportional to the largest value (the api only returns
// the top 5, so a share of the list would overstate each item)
export function RankingChart({
  title,
  description,
  emptyMessage,
  items,
  formatValue,
}: RankingChartProps) {
  const { shouldReduce } = useMotionSafe()
  const max = useMemo(
    () => Math.max(...items.map((item) => item.value), 1),
    [items],
  )

  return (
    <section className="border-border min-w-0 border-t pt-5">
      <header className="mb-4">
        <TechnicalLabel>Ranking</TechnicalLabel>
        <h2 className="text-foreground mt-1 text-lg font-bold">{title}</h2>
        <p className="text-muted-foreground mt-1 text-sm">{description}</p>
      </header>

      {items.length === 0 ? (
        <p className="text-muted-foreground border-border border-l-2 py-1 pl-3 text-sm">
          {emptyMessage}
        </p>
      ) : (
        <ol className="divide-border flex flex-col divide-y">
          {items.map((item, index) => {
            const pct = (item.value / max) * 100
            return (
              <li key={item.id} className="py-3">
                <div className="flex items-baseline gap-3 text-sm">
                  <RowIndex value={index + 1} />
                  <span className="text-foreground min-w-0 flex-1 truncate font-medium">
                    {item.label}
                  </span>
                  <span className="font-geologica text-foreground shrink-0 font-semibold tabular-nums">
                    {formatValue(item.value)}
                  </span>
                </div>
                <div className="bg-muted mt-2 h-1 overflow-hidden rounded-full">
                  <motion.div
                    initial={shouldReduce ? { width: `${pct}%` } : { width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{
                      duration: motionTokens.durations.slow,
                      delay: shouldReduce ? 0 : index * 0.08,
                      ease: motionTokens.ease.out,
                    }}
                    className="bg-tg-brand-blue h-full"
                  />
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

// five rows, the most the api returns, with the same rhythm
export function RankingChartSkeleton() {
  return (
    <div className="border-border border-t pt-5">
      <div className="mb-4">
        <Skeleton className="h-3 w-16" />
        <div className="mt-1 flex h-7 items-center">
          <Skeleton className="h-5 w-1/2" />
        </div>
        {/* the description wraps to two lines on a phone */}
        <div className="mt-1 flex h-10 items-start sm:h-5 sm:items-center">
          <Skeleton className="h-3.5 w-3/4" />
        </div>
      </div>
      <div className="divide-border flex flex-col divide-y">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="py-3">
            <div className="flex h-5 items-center justify-between gap-3">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-16 shrink-0" />
            </div>
            <Skeleton className="mt-2 h-1 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}
