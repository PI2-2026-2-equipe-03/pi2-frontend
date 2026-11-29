import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

// same line boxes as the quadra card (24px title, 22.75px arena name)
export function QuadraCardSkeleton() {
  return (
    <Card className="shadow-card overflow-hidden rounded-2xl py-0">
      <Skeleton className="h-28 rounded-none" />
      <div className="space-y-1.5 p-4">
        <div className="flex h-6 items-center">
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="flex h-[22.75px] items-center">
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
    </Card>
  )
}
