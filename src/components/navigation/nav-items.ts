import type { LucideIcon } from 'lucide-react'
import {
  ArrowLeft,
  Briefcase,
  Ellipsis,
  Film,
  Gauge,
  Handshake,
  Home,
  LayoutDashboard,
  LayoutGrid,
  MapPin,
  User,
} from 'lucide-react'

import type { UserRole } from '@/lib/types'

export type NavItem = {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
  // sem roles: visível para qualquer perfil
  roles?: readonly UserRole[]
  // an overflow tab is a button, not a link: BottomNav renders it that way
  // and the active check below treats it as a container for other routes
  overflow?: boolean
}

// single source for the app area: the sidebar, the bottom nav and the profile
// hub all derive from this list, so a destination is declared exactly once
export const APP_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Início', to: '/app', icon: Home, end: true },
  { label: 'Replays', to: '/app/replays', icon: Film },
  { label: 'Arenas', to: '/app/arenas', icon: MapPin },
  { label: 'Quadras', to: '/app/quadras', icon: LayoutGrid },
  {
    label: 'Solicitar gestão',
    to: '/app/solicitar-gestor',
    icon: Briefcase,
    roles: ['USR'],
  },
  {
    label: 'Gestão',
    to: '/admin',
    icon: LayoutDashboard,
    roles: ['ADM', 'CLI'],
  },
]

// not part of APP_NAV_ITEMS because the sidebar keeps the profile in its
// footer, next to the logout button
const PROFILE_ITEM: NavItem = { label: 'Perfil', to: '/app/perfil', icon: User }

// d-01: four tabs at the bottom, because the ux ceiling is five
const TAB_ROUTES: readonly string[] = ['/app', '/app/replays', '/app/arenas']

export const APP_TAB_ITEMS: readonly NavItem[] = [
  ...APP_NAV_ITEMS.filter((item) => TAB_ROUTES.includes(item.to)),
  PROFILE_ITEM,
]

// derived, never hand-written: whatever the bottom nav leaves out surfaces in
// the profile screen, so adding an item above cannot orphan a route on mobile
export const APP_SECONDARY_ITEMS: readonly NavItem[] = APP_NAV_ITEMS.filter(
  (item) => !TAB_ROUTES.includes(item.to),
)

// single source for the admin area: the sidebar derives from this list, so a
// destination is declared exactly once
export const ADMIN_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Dashboard', to: '/admin', icon: Gauge, end: true },
  { label: 'Quadras', to: '/admin/quadras', icon: LayoutGrid },
  // CLI-only (F7-23 / pi2-backend B7-07): sponsors are the gestor's commercial
  // data, so the admin neither sees the entry nor can open the route
  {
    label: 'Patrocinadores',
    to: '/admin/patrocinadores',
    icon: Handshake,
    roles: ['CLI'],
  },
  // both roles: B6-29 (pi2-backend#80) moved the scoping into GET /arenas, which
  // now runs requireAuth and filters by id_gestor for a CLI, so a gestor sees only
  // its own arenas without the front knowing the domain id. the agent token
  // actions stay ADM-only inside the screen, and creating an arena as ADM still
  // waits on B6-30 (pi2-backend#81) for a managers list
  { label: 'Arenas', to: '/admin/arenas', icon: MapPin },
  // ADM-only: manager request moderation (F6-10)
  {
    label: 'Solicitações',
    to: '/admin/solicitacoes',
    icon: Briefcase,
    roles: ['ADM'],
  },
]

// the overflow tab owns no route: it is a container. a distinct, unreachable
// route keeps it from ever matching a real NavLink
export const ADMIN_OVERFLOW_TO = '/admin/__mais'

// the app tab is not a section of admin, so it does not come from
// ADMIN_NAV_ITEMS; the rest does
const ADMIN_OVERFLOW_LABEL = 'Mais'
const ADMIN_OVERFLOW_ICON = Ellipsis
const ADMIN_APP_ITEM: NavItem = { label: 'App', to: '/app', icon: ArrowLeft }

// four slots is the ceiling the FM-01 set: two sections, the "Mais" overflow
// and the App tab. below lg the bar is the only way in, so a section that misses
// the fixed slots goes to the overflow instead of being unreachable
const ADMIN_FIXED_TAB_COUNT = 2

// the overflow item is a pseudo-nav-item: BottomNav renders it as a button that
// opens the sheet. the label is reused by the active check below
export const ADMIN_MAIS_ITEM: NavItem = {
  label: ADMIN_OVERFLOW_LABEL,
  to: ADMIN_OVERFLOW_TO,
  icon: ADMIN_OVERFLOW_ICON,
  overflow: true,
}

export const ADMIN_TAB_ITEMS: readonly NavItem[] = [
  ...ADMIN_NAV_ITEMS.slice(0, ADMIN_FIXED_TAB_COUNT),
  ADMIN_MAIS_ITEM,
  ADMIN_APP_ITEM,
]

// everything that did not earn a fixed slot, derived: a new section is one line
// in ADMIN_NAV_ITEMS and it lands here with nobody touching the bar
export const ADMIN_OVERFLOW_ITEMS: readonly NavItem[] = ADMIN_NAV_ITEMS.slice(
  ADMIN_FIXED_TAB_COUNT,
)

// the "Mais" tab is active while the user sits in any of its sections; without
// it the user loses the cue of where they are, because every overflow route
// lives outside the two fixed slots
export function isAdminOverflowActive(
  pathname: string,
  items: readonly NavItem[] = ADMIN_OVERFLOW_ITEMS,
): boolean {
  return items.some((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to),
  )
}

// one role filter for every consumer of the lists above
export function visibleNavItems(
  items: readonly NavItem[],
  role: UserRole | undefined,
): readonly NavItem[] {
  return items.filter(
    (item) => !item.roles || (role && item.roles.includes(role)),
  )
}

// derived section number for EditorialPageHeader: position in the visible
// nav items list (1-based). the overflow item and the App tab are not sections.
export function sectionNumberFor(
  pathname: string,
  items: readonly NavItem[],
  role: UserRole | undefined,
): number | undefined {
  const visible = visibleNavItems(items, role)
  // sections are the visible items that are not overflow and not the App tab
  const sections = visible.filter(
    (item) => !item.overflow && item.to !== '/app',
  )
  const index = sections.findIndex((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to),
  )
  return index >= 0 ? index + 1 : undefined
}
