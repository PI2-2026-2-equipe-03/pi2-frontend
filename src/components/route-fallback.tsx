import { Logo } from '@/components/logo'
import { RepetecoLoader } from '@/components/repeteco-loader'
import { TechnicalLabel } from '@/components/technical-label'
import { Skeleton } from '@/components/ui/skeleton'

// shown while an area chunk is still in flight. the shell lives in the entry
// chunk, so switching areas never leaves the viewport blank.
export function RouteFallback() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="bg-background text-foreground flex min-h-svh flex-col"
    >
      <span className="sr-only">Carregando…</span>

      {/* the wordmark is real text: it also makes the paint a contentful one,
          so the measured first paint is what the user actually sees */}
      <div className="flex items-center justify-between border-b px-6 py-4">
        <Logo className="text-xl" />
        <Skeleton className="size-9 rounded-full" />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6">
        <RepetecoLoader label="" className="text-tg-brand-text size-12" />
        <TechnicalLabel>Carregando</TechnicalLabel>
      </div>
    </div>
  )
}
