import { X } from 'lucide-react'
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react'

import { TechnicalLabel } from '@/components/technical-label'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useMediaQuery } from '@/lib/use-media-query'
import { cn } from '@/lib/utils'

// lg (64rem): side by side from here up, a drawer below
const SIDE_BY_SIDE_QUERY = '(min-width: 64rem)'

type InspectorPanelProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** technical line under the title, e.g. the court code */
  kicker?: string
  description?: string
  children: ReactNode
  /**
   * where focus returns on close. defaults to whatever had focus when the
   * panel opened; pass it when that element can disappear (a deleted row) or
   * is a button Safari does not focus on click.
   */
  restoreFocusTo?: RefObject<HTMLElement | null>
  className?: string
}

// record inspector. from lg it is a column next to the list (non-modal: the
// list stays usable), below lg it is a Sheet: a drawer on tablet, the whole
// screen on a phone. both close on Escape and give focus back to the opener.
export function InspectorPanel({
  open,
  onOpenChange,
  title,
  kicker,
  description,
  children,
  restoreFocusTo,
  className,
}: InspectorPanelProps) {
  const sideBySide = useMediaQuery(SIDE_BY_SIDE_QUERY)
  const opener = useRef<HTMLElement | null>(null)
  const headingRef = useRef<HTMLHeadingElement | null>(null)

  // capture the opener only on the transition from closed to open, not on
  // every render while open. this avoids capturing the panel's own title when
  // StrictMode re-runs the effect after the title has already received focus
  const wasOpen = useRef(false)
  useLayoutEffect(() => {
    if (open && !wasOpen.current) {
      const active = document.activeElement
      opener.current =
        active instanceof HTMLElement && active !== document.body
          ? active
          : null
    }
    wasOpen.current = open
  }, [open])

  function returnFocus() {
    const target = restoreFocusTo?.current ?? opener.current
    if (target?.isConnected) target.focus()
  }

  // side-by-side is not a dialog, so radix is not there to move focus in
  useEffect(() => {
    if (open && sideBySide) headingRef.current?.focus()
  }, [open, sideBySide])

  if (!sideBySide) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className={cn('w-full sm:max-w-none md:max-w-md', className)}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            returnFocus()
          }}
        >
          <SheetHeader className="border-border border-b pr-12">
            {kicker ? <TechnicalLabel>{kicker}</TechnicalLabel> : null}
            <SheetTitle className="text-lg">{title}</SheetTitle>
            <SheetDescription className={description ? undefined : 'sr-only'}>
              {description ?? title}
            </SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            {children}
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  if (!open) return null

  return (
    <aside
      aria-label={title}
      data-slot="inspector-panel"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return
        event.stopPropagation()
        onOpenChange(false)
        returnFocus()
      }}
      className={cn(
        'bg-card border-border flex w-full max-w-sm shrink-0 flex-col rounded-xl border',
        className,
      )}
    >
      <div className="border-border flex items-start justify-between gap-3 border-b p-4">
        <div className="flex min-w-0 flex-col gap-1">
          {kicker ? <TechnicalLabel>{kicker}</TechnicalLabel> : null}
          {/* focus lands on the title, not on the whole card: a ring around the
              panel says nothing, the heading is what a reader needs announced */}
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="text-foreground text-lg font-semibold outline-none"
          >
            {title}
          </h2>
          {description ? (
            <p className="text-muted-foreground text-sm">{description}</p>
          ) : null}
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Fechar painel"
          onClick={() => {
            onOpenChange(false)
            returnFocus()
          }}
        >
          <X />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
    </aside>
  )
}
