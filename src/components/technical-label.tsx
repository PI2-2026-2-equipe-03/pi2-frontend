import { Check,Copy } from 'lucide-react'
import * as React from 'react'
import { useCallback } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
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
function TechnicalCode({
  className,
  copyable = true,
  label = 'Copiar',
  ...props
}: React.ComponentProps<'code'> & { copyable?: boolean; label?: string }) {
  const [copied, setCopied] = React.useState(false)

  const handleCopy = useCallback(async () => {
    const text = props.children
    if (typeof text === 'string') {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success(`${label} copiado`)
      setTimeout(() => setCopied(false), 1500)
    }
  }, [label, props.children])

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <code
          data-slot="technical-code"
          className={cn(
            'bg-muted text-foreground rounded-sm px-1.5 py-0.5 font-mono text-xs break-all select-all',
            className,
          )}
          {...props}
        />
      </TooltipTrigger>
      <TooltipContent side="top" align="center">
        {copyable ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleCopy}
            aria-label={copied ? 'Copiado' : label}
            className="h-7 w-7 p-0"
          >
            {copied ? (
              <Check className="size-4 text-green-500" />
            ) : (
              <Copy className="size-4" />
            )}
          </Button>
        ) : (
          <span className="text-muted-foreground px-2 py-1 text-xs">
            {label}
          </span>
        )}
      </TooltipContent>
    </Tooltip>
  )
}

export { RowIndex, TechnicalCode, TechnicalLabel }
