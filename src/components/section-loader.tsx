import { RepetecoLoader } from '@/components/repeteco-loader'
import { cn } from '@/lib/utils'

// shared wrapper for section skeletons: centers the brand loader on a circular
// card backdrop. the backdrop MUST be a flex container itself: the loader is an
// inline-level box, so in a block/inline backdrop it sits on a line box and
// inherits the descender leading — measured 42x49 instead of 42x42, which
// rounded-full then paints as an oval. items-center/justify-center kill the
// line box. verified by measuring the rendered box, not by reading the spec.
type SectionLoaderProps = {
  /** optional custom className for spacing or positioning tweaks */
  className?: string
}

export function SectionLoader({ className }: SectionLoaderProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'text-tg-brand-text pointer-events-none inline-flex',
        className,
      )}
    >
      <span className="bg-card border-border inline-flex items-center justify-center rounded-full border p-2 shadow-sm">
        <RepetecoLoader label="" className="size-6" />
      </span>
    </span>
  )
}
