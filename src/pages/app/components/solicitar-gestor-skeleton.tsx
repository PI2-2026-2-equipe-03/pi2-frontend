import { stickyActionBarInset } from '@/components/navigation/sticky-action-bar'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

// same grid and field classes as the form (label 14px + gap + input), so the
// form lands without moving the page. shown while the role gate asks /me.
function FieldSkeleton({ wide = false }: { wide?: boolean }) {
  return (
    <div className={cn('min-w-0 space-y-2', wide && 'sm:col-span-2')}>
      <Skeleton className="h-3.5 w-1/4" />
      <Skeleton className="h-touch-min dense:h-9 w-full" />
    </div>
  )
}

export function SolicitarGestorSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className={cn(
        'mx-auto flex max-w-2xl flex-col gap-6',
        stickyActionBarInset,
      )}
    >
      <span className="sr-only">Carregando o formulário…</span>
      {/* the title wraps to two lines under md: heights measured on the page */}
      <div className="h-[7.67rem] space-y-3 md:h-[4.05rem]">
        <Skeleton className="h-8 w-3/4 md:h-10 md:w-1/2" />
        <Skeleton className="h-5 w-full md:w-2/3" />
      </div>
      <Card className="p-5 md:p-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <FieldSkeleton />
          <FieldSkeleton />
          <FieldSkeleton wide />
          <FieldSkeleton />
          <FieldSkeleton />
          <FieldSkeleton wide />
          <FieldSkeleton wide />
          <FieldSkeleton />
          <FieldSkeleton />
        </div>
      </Card>
    </div>
  )
}
