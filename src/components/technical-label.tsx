import * as React from 'react'

import { formatIndex } from '@/lib/format-index'
import { cn } from '@/lib/utils'

// the technical layer: monospaced, uppercase, tracked-out. it labels and
// indexes; it never carries the message. text-2xs is the floor of the scale.
const BASE =
  'font-mono text-2xs font-medium tracking-[0.12em] uppercase tabular-nums'

type TechnicalLabelProps = React.ComponentProps<'span'> & {
  // muted is the default; brand is the blue *text* token, never the surface
  tone?: 'muted' | 'brand'
}

function TechnicalLabel({
  className,
  tone = 'muted',
  ...props
}: TechnicalLabelProps) {
  return (
    <span
      data-slot="technical-label"
      className={cn(
        BASE,
        tone === 'brand' ? 'text-tg-brand-text' : 'text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}

// row index in a list: decorative order, so it is hidden from readers
function RowIndex({
  value,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children'> & { value: number }) {
  return (
    <span
      data-slot="row-index"
      aria-hidden="true"
      className={cn(BASE, 'text-muted-foreground', className)}
      {...props}
    >
      {formatIndex(value)}
    </span>
  )
}

// identifier the user may need to read out or copy (camera code, court id):
// monospaced so characters are not ambiguous, selectable in one click
function TechnicalCode({ className, ...props }: React.ComponentProps<'code'>) {
  return (
    <code
      data-slot="technical-code"
      className={cn(
        'bg-muted text-foreground rounded-sm px-1.5 py-0.5 font-mono text-xs break-all select-all',
        className,
      )}
      {...props}
    />
  )
}

export { RowIndex, TechnicalCode, TechnicalLabel }
