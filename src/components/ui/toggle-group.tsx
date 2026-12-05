import { cva, type VariantProps } from 'class-variance-authority'
import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui'
import * as React from 'react'

import { cn } from '@/lib/utils'

const toggleVariants = cva(
  "inline-flex h-touch-min dense:h-9 min-w-touch-min dense:min-w-9 cursor-pointer items-center justify-center gap-2 px-3 text-sm font-medium whitespace-nowrap transition-[color,background-color,box-shadow] outline-none focus-visible:z-10 focus-visible:border-ring focus-visible:ring-ring/70 focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // on = brand blue surface with white text (the chip's pair), off = outline
        outline:
          'border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground dark:bg-input/30 data-[state=on]:bg-tg-brand-blue data-[state=on]:text-white data-[state=on]:border-tg-brand-blue dark:data-[state=on]:bg-tg-brand-blue',
      },
    },
    defaultVariants: { variant: 'outline' },
  },
)

// the group is a joined bar: one border around it, shared edges inside, so a
// segmented control reads as one control and not as three chips
function ToggleGroup({
  className,
  variant,
  children,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root> &
  VariantProps<typeof toggleVariants>) {
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      className={cn(
        'inline-flex w-fit items-stretch rounded-md shadow-xs',
        className,
      )}
      {...props}
    >
      <ToggleGroupContext value={{ variant }}>{children}</ToggleGroupContext>
    </ToggleGroupPrimitive.Root>
  )
}

const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleVariants>
>({})

function ToggleGroupItem({
  className,
  variant,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Item> &
  VariantProps<typeof toggleVariants>) {
  const context = React.useContext(ToggleGroupContext)
  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      className={cn(
        toggleVariants({ variant: variant ?? context.variant }),
        'border first:rounded-l-md last:rounded-r-md [&:not(:first-child)]:-ml-px',
        className,
      )}
      {...props}
    />
  )
}

export { ToggleGroup, ToggleGroupItem }
