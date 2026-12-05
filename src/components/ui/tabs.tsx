import { Tabs as TabsPrimitive } from 'radix-ui'
import * as React from 'react'

import { cn } from '@/lib/utils'

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn('flex flex-col gap-4', className)}
      {...props}
    />
  )
}

// underline style, not a pill group: the yellow pill belongs to navigation
// ("where you are"), and a tab is a section of the same screen. the active
// mark is a 2px blue rule on the baseline, so there is one yellow per screen.
function TabsList({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        'border-border flex w-full [scrollbar-width:none] items-stretch gap-1 overflow-x-auto border-b [&::-webkit-scrollbar]:hidden',
        className,
      )}
      {...props}
    />
  )
}

// focus: the ring is drawn inset, otherwise the list's overflow clips it
function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        'text-muted-foreground hover:text-foreground h-touch-min dense:h-9 relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none',
        'focus-visible:ring-ring/70 focus-visible:ring-[3px] focus-visible:ring-inset',
        'data-[state=active]:text-tg-brand-text',
        "after:bg-tg-brand-text after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:scale-x-0 after:transition-transform after:duration-150 after:content-[''] data-[state=active]:after:scale-x-100",
        'disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4',
        'motion-reduce:after:transition-none',
        className,
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn(
        'focus-visible:ring-ring/70 flex-1 outline-none focus-visible:ring-[3px]',
        className,
      )}
      {...props}
    />
  )
}

export { Tabs, TabsContent, TabsList, TabsTrigger }
