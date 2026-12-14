import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import * as React from 'react'

import { RepetecoLoader } from '@/components/repeteco-loader'
import { cn } from '@/lib/utils'

// focus ring is /70, not shadcn's /50: at /50 it measures ~2.8:1 against the
// page, under the 3:1 WCAG asks of a focus indicator. `shadcn add` brings /50
// back, so keep this when regenerating.
const buttonVariants = cva(
  "cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/70 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98]',
        destructive:
          'bg-danger text-danger-foreground hover:bg-danger/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 active:scale-[0.98]',
        outline:
          'border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50 active:scale-[0.98]',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary/80 active:scale-[0.98]',
        // accent agora é uma superfície discreta: a transparência do dark
        // deixava o hover imperceptível.
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
        brand:
          'bg-tg-brand-yellow text-tg-brand-blue-dark font-semibold shadow-sm hover:bg-tg-brand-yellow/90 hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]',
        brandOutline:
          'border border-tg-brand-text text-tg-brand-text hover:bg-tg-brand-blue hover:text-white active:scale-[0.98]',
      },
      size: {
        // touch token by default, back to the current density with a mouse (dense)
        default: 'h-touch-min dense:h-9 px-4 py-2 has-[>svg]:px-3',
        xs: "h-touch-min dense:h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-touch-min dense:h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-touch-min dense:h-10 rounded-md px-6 has-[>svg]:px-4',
        icon: 'size-touch-min dense:size-9',
        'icon-xs':
          "size-touch-min dense:size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-touch-min dense:size-8',
        'icon-lg': 'size-touch-min dense:size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  loading = false,
  loadingText,
  children,
  disabled,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** pending state: brand loader before the label, button inert and busy */
    loading?: boolean
    /** optional text to show while loading; when omitted, children are kept alongside the loader */
    loadingText?: string
  }) {
  const Comp = asChild ? Slot.Root : 'button'
  // asChild cannot take a sibling next to its child, so loading is a no-op there
  const showLoader = loading && !asChild

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(
        buttonVariants({ variant, size, className }),
        // pending is not disabled-looking: the loader is what says "working"
        showLoader && 'disabled:opacity-100',
      )}
      disabled={disabled || showLoader}
      aria-busy={showLoader || undefined}
      {...props}
    >
      {/* one expression, not a loader slot plus children: radix's Slot counts a
          null sibling as a second child and throws, which crashed every asChild
          button — the 404 page and the permission-denied screen among them */}
      {showLoader ? (
        <>
          <RepetecoLoader label="" className="size-4 shrink-0" />
          {loadingText ?? children}
        </>
      ) : (
        children
      )}
    </Comp>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export { Button, buttonVariants }
