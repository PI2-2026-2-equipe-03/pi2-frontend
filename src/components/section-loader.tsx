import { RepetecoLoader } from '@/components/repeteco-loader'
import { cn } from '@/lib/utils'

// shared wrapper for section skeletons: centers the brand loader with a
// consistent card-like backdrop. the loader itself remains inline-flex so it
// centers naturally without flexbox on the wrapper.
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
      <span className="bg-card border-border rounded-full border p-2 shadow-sm">
        <RepetecoLoader label="" className="size-6" />
      </span>
    </span>
  )
}