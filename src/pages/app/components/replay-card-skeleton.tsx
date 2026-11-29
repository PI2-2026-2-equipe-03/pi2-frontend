import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

// mirrors ReplayCard line by line: 24px title, two 20px meta rows, and a footer
// as tall as its icon buttons (44px on touch, 32px with a mouse)
export function ReplayCardSkeleton() {
  return (
    <Card className="shadow-card overflow-hidden rounded-2xl py-0">
      <Skeleton className="aspect-video rounded-none" />
      <div className="space-y-2 p-4">
        <div className="flex h-6 items-center">
          <Skeleton className="h-4 w-3/4" />
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex h-5 items-center">
            <Skeleton className="h-3 w-1/2" />
          </div>
          <div className="flex h-5 items-center">
            <Skeleton className="h-3 w-2/5" />
          </div>
        </div>
        <div className="flex items-center justify-between pt-2">
          <Skeleton className="h-4 w-16" />
          <div className="flex gap-1">
            <Skeleton className="size-touch-min dense:size-8 rounded-md" />
            <Skeleton className="size-touch-min dense:size-8 rounded-md" />
          </div>
        </div>
      </div>
    </Card>
  )
}
