import { motion } from 'framer-motion'
import { type ReactElement, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'

import { useCurrentUser } from '@/lib/api/queries'
import { useHaptics } from '@/lib/haptics'
import { useMotionSafe } from '@/lib/motion'
import { cn } from '@/lib/utils'

import { type NavItem, visibleNavItems } from './nav-items'

// row (3.5rem) + top border + the device safe area. the shell reserves exactly
// this much below the content, otherwise the last item of every list ends up
// behind the fixed bar — the classic bug of this component
export const bottomNavInset =
  'pb-[calc(3.5rem+1px+var(--tg-safe-area-bottom))] lg:pb-0'

type BottomNavProps = {
  items: readonly NavItem[]
  // sections that overflow the fixed slots; only these are navigable, no
  // password: a route with no tab still has a path to it
  overflowItems?: readonly NavItem[]
  // how the "Mais" tab opens the overflow sections. optional on purpose: the
  // app area passes neither and the bar behaves exactly as it did before
  overflowRender?: (options: {
    open: boolean
    onOpenChange: (open: boolean) => void
    trigger: ReactElement
    items: readonly NavItem[]
  }) => ReactElement
  // active state for the "Mais" tab, computed by the area that owns the routes
  overflowActive?: boolean
}

export function BottomNav({
  items,
  overflowItems,
  overflowRender,
  overflowActive = false,
}: BottomNavProps) {
  const { data: currentUser } = useCurrentUser()
  const motionSafe = useMotionSafe()
  const vibrate = useHaptics()
  const visible = visibleNavItems(items, currentUser?.role)
  const [overflowOpen, setOverflowOpen] = useState(false)
  const { pathname } = useLocation()

  const overflowEnabled = Boolean(
    overflowRender && overflowItems && overflowItems.length > 0,
  )

  // without overflow sections the "Mais" tab owns no route at all, so it is
  // dropped instead of pointing at a path nobody can reach
  const tabs = overflowEnabled
    ? visible
    : visible.filter((item) => !item.overflow)

  return (
    <nav
      data-slot="bottom-nav"
      aria-label="Navegação principal"
      // z-sticky (50) stays below the overlay (60) on purpose: a bottom sheet
      // covers the bar instead of fighting it for the same strip
      className="bg-background/95 border-border z-sticky pb-safe-bottom fixed inset-x-0 bottom-0 border-t backdrop-blur-md lg:hidden"
    >
      <ul className="flex items-stretch">
        {tabs.map((item) => {
          const Icon = item.icon
          const overflowTab = Boolean(item.overflow) && overflowEnabled
          const isActive = item.overflow
            ? overflowActive
            : activeFor(item, pathname)

          const content = (
            <>
              <span className="relative isolate inline-flex items-center justify-center rounded-full px-4 py-1">
                {isActive ? (
                  <motion.span
                    layoutId="bottom-nav-pill"
                    className="bg-tg-brand-yellow absolute inset-0 -z-10 rounded-full"
                    transition={motionSafe.transition({
                      type: 'spring',
                      stiffness: 500,
                      damping: 40,
                    })}
                  />
                ) : null}
                <Icon
                  className={cn(
                    'size-5 shrink-0',
                    isActive && 'text-tg-brand-blue-dark',
                  )}
                />
              </span>
              <span className="truncate">{item.label}</span>
            </>
          )

          return (
            <li key={item.to} className="flex-1">
              {overflowTab && overflowRender ? (
                overflowRender({
                  open: overflowOpen,
                  onOpenChange: setOverflowOpen,
                  trigger: (
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-expanded={overflowOpen}
                      onClick={() => {
                        setOverflowOpen((value) => !value)
                        vibrate()
                      }}
                      className={cn(
                        'text-2xs min-h-touch-min min-w-touch-min flex h-14 w-full flex-col items-center justify-center gap-1 font-medium transition-colors',
                        'focus-visible:ring-ring focus-visible:ring-2 focus-visible:-outline-offset-2 focus-visible:outline-none',
                        isActive
                          ? 'text-tg-brand-text'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {content}
                    </button>
                  ),
                  items: overflowItems ?? [],
                })
              ) : (
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={() => vibrate()}
                  className={({ isActive }) =>
                    cn(
                      'text-2xs min-h-touch-min min-w-touch-min flex h-14 flex-col items-center justify-center gap-1 font-medium transition-colors',
                      'focus-visible:ring-ring focus-visible:ring-2 focus-visible:-outline-offset-2 focus-visible:outline-none',
                      isActive
                        ? 'text-tg-brand-text'
                        : 'text-muted-foreground hover:text-foreground',
                    )
                  }
                >
                  {() => content}
                </NavLink>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

// a tab is active on its own route and, unless end:true, on anything under it
function activeFor(item: NavItem, pathname: string): boolean {
  return item.end ? pathname === item.to : pathname.startsWith(item.to)
}
