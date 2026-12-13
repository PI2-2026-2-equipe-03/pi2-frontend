import { MotionConfig } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { type ReactElement } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'

import { BottomSheet } from '@/components/bottom-sheet'
import { BottomNav, bottomNavInset } from '@/components/navigation/bottom-nav'
import {
  ADMIN_NAV_ITEMS,
  ADMIN_OVERFLOW_ITEMS,
  ADMIN_TAB_ITEMS,
  isAdminOverflowActive,
  type NavItem,
} from '@/components/navigation/nav-items'
import { ProfileMenu } from '@/components/navigation/profile-menu'
import { SideNav, SideNavFooter } from '@/components/navigation/side-nav'
import {
  headerIconClasses,
  SiteHeader,
} from '@/components/navigation/site-header'
import { RouteTransition } from '@/components/route-transition'
import { SkipLink } from '@/components/skip-link'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

// layout do administrador: topbar azul + sidebar escuro + main
export function AdminLayout() {
  const { pathname } = useLocation()

  return (
    // reducedMotion="user" is what honors prefers-reduced-motion for every
    // framer animation in this area; it lives here, not at the root, so the
    // auth entry chunk does not preload framer-motion
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <div className="bg-background text-foreground flex min-h-svh flex-col">
          <SkipLink />
          {/* the hamburger is gone: below lg the BottomNav navigates */}
          <SiteHeader logoTo="/admin">
            <ProfileMenu
              className={headerIconClasses}
              extraItems={
                <>
                  <DropdownMenuItem asChild>
                    <Link to="/app">
                      <ArrowLeft className="size-4" />
                      Voltar ao app
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              }
            />
            <ThemeToggle className={headerIconClasses} />
          </SiteHeader>

          {/* the inset lives on the row, not on <main>, so it adds to the page
              padding instead of competing with it */}
          <div className={cn('flex flex-1', bottomNavInset)}>
            <aside className="bg-sidebar text-sidebar-foreground border-sidebar-border z-sidebar top-header sticky hidden h-[calc(100svh-var(--tg-header-height))] w-56 shrink-0 flex-col justify-between overflow-y-auto border-r py-6 lg:flex">
              <SideNav items={ADMIN_NAV_ITEMS} pillId="admin-nav-pill" />
              <SideNavFooter showBackToApp />
            </aside>

            <main id="main-content" className="min-w-0 flex-1 p-4 md:p-8">
              <RouteTransition>
                <Outlet />
              </RouteTransition>
            </main>
          </div>

          <BottomNav
            items={ADMIN_TAB_ITEMS}
            overflowItems={ADMIN_OVERFLOW_ITEMS}
            overflowActive={isAdminOverflowActive(pathname)}
            overflowRender={renderAdminOverflow}
          />
        </div>
      </TooltipProvider>
    </MotionConfig>
  )
}

// this sheet is NOT the drawer removed above: the bar navigates, and this sheet
// only opens on a visible, labeled tab, holding the sections that did not earn
// a fixed slot. the "Fechar" label translated in sheet.tsx is reused here
function renderAdminOverflow({
  open,
  onOpenChange,
  trigger,
  items,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger: ReactElement
  items: readonly NavItem[]
}): ReactElement {
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      // BottomSheet wires its own SheetTrigger with asChild, so the tab button
      // keeps its markup and focus lands back on it on close
      trigger={trigger}
      title="Mais seções"
      className="bg-sidebar text-sidebar-foreground"
      bodyClassName="px-3 py-2"
    >
      <SideNav items={items} />
    </BottomSheet>
  )
}
