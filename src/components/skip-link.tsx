import { cn } from '@/lib/utils'

/**
 * Skip to main content link for keyboard accessibility.
 * Visible only when focused, placed at the top of the page.
 */
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className={cn(
        'sr-only focus:not-sr-only',
        'fixed top-4 left-4 z-[100]',
        'inline-flex items-center gap-2',
        'bg-tg-brand-blue rounded-md px-4 py-2',
        'text-sm font-medium text-white',
        'shadow-lg',
        'focus:ring-tg-brand-blue focus:ring-offset-background focus:ring-2 focus:ring-offset-2 focus:outline-none',
      )}
    >
      Pular para o conteúdo principal
    </a>
  )
}
