import { ChevronRight, Mail, ShieldCheck, User } from 'lucide-react'
import { Link } from 'react-router-dom'

import { AvatarUsuario } from '@/components/avatar-usuario'
import {
  APP_SECONDARY_ITEMS,
  visibleNavItems,
} from '@/components/navigation/nav-items'
import { QueryErrorState } from '@/components/query-error-state'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useCurrentUser } from '@/lib/api/queries'
import type { UserRole } from '@/lib/types'

import { AppearanceCard } from './components/appearance-card'
import { ChangePasswordDialog } from './components/change-password-dialog'
import { SignOutCard } from './components/sign-out-card'

const ROLE_LABELS: Record<UserRole, string> = {
  ADM: 'Administrador',
  CLI: 'Gestor de arena',
  USR: 'Usuário',
}

// same card as the loaded profile: avatar + name/role, three icon rows and
// the change-password button
function ProfileSkeleton() {
  return (
    <Card role="status" aria-busy="true" className="gap-5 p-5 md:p-6">
      <span className="sr-only">Carregando seu perfil…</span>
      <div className="flex items-center gap-4">
        <Skeleton className="size-16 shrink-0 rounded-full md:size-20" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-5 w-2/3 md:h-6" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
      <div className="grid gap-4">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex items-start gap-3">
            <Skeleton className="mt-0.5 size-5 shrink-0" />
            <div className="flex flex-1 flex-col">
              <div className="flex h-5 items-center">
                <Skeleton className="h-3.5 w-12" />
              </div>
              <div className="flex h-6 items-center">
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-touch-min dense:h-9 w-full sm:w-32" />
    </Card>
  )
}

// same rows as the loaded "Outras seções": the role is only known after /me,
// and the sign-out card sits below, so the list must not pop in and push it
function SecondarySkeleton() {
  return (
    <Card role="status" aria-busy="true" className="gap-1 p-2">
      <span className="sr-only">Carregando outras seções…</span>
      <div className="flex h-5 items-center px-3 pt-1">
        <Skeleton className="h-3.5 w-28" />
      </div>
      {Array.from({ length: 2 }, (_, index) => (
        <div key={index} className="h-touch-min flex items-center gap-3 px-3">
          <Skeleton className="size-5 shrink-0" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      ))}
    </Card>
  )
}

// tela de perfil, dados de GET /me. blocks, top to bottom: account data (the
// only /me-dependent one, and where a name/photo form belongs), appearance,
// other sections, session
export function Perfil() {
  const currentUser = useCurrentUser()
  const secondaryItems = visibleNavItems(
    APP_SECONDARY_ITEMS,
    currentUser.data?.role,
  )

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header>
        <h1 className="text-tg-brand-text text-2xl font-bold md:text-3xl">
          Meu perfil
        </h1>
        <p className="text-muted-foreground">Os dados da sua conta</p>
      </header>

      {currentUser.isPending ? (
        <ProfileSkeleton />
      ) : currentUser.isError ? (
        <QueryErrorState
          title="Não foi possível carregar seu perfil"
          error={currentUser.error}
          onRetry={() => void currentUser.refetch()}
          isRetrying={currentUser.isFetching}
        />
      ) : (
        <Card className="gap-5 p-5 md:p-6">
          <div className="flex items-center gap-4">
            <AvatarUsuario
              usuario={currentUser.data}
              className="size-16 md:size-20"
            />
            <div className="min-w-0">
              <p className="text-lg font-bold break-words md:text-xl">
                {currentUser.data.name}
              </p>
              <p className="text-muted-foreground text-sm">
                {ROLE_LABELS[currentUser.data.role]}
              </p>
            </div>
          </div>
          <dl className="grid gap-4">
            {[
              { icon: User, label: 'Nome', value: currentUser.data.name },
              { icon: Mail, label: 'E-mail', value: currentUser.data.email },
              {
                icon: ShieldCheck,
                label: 'Perfil',
                value: ROLE_LABELS[currentUser.data.role],
              },
            ].map(({ icon: Icon, label, value }) => (
              // dl only allows dt/dd inside the group, so the icon lives in the dt
              <div key={label}>
                <dt className="text-muted-foreground relative pl-8 text-sm">
                  <Icon
                    aria-hidden
                    className="text-tg-brand-text absolute top-0.5 left-0 size-5"
                  />
                  {label}
                </dt>
                <dd className="pl-8 font-medium break-words">{value}</dd>
              </div>
            ))}
          </dl>

          <ChangePasswordDialog />
        </Card>
      )}

      <AppearanceCard />

      {/* d-01 moved Quadras, Solicitar gestão and Gestão out of the bottom
          tabs, so the profile is the way to them. the list is derived from the
          shared nav items, not retyped */}
      {currentUser.isPending ? (
        <SecondarySkeleton />
      ) : secondaryItems.length > 0 ? (
        <Card className="gap-1 p-2">
          <h2 className="text-muted-foreground px-3 pt-1 text-sm font-medium">
            Outras seções
          </h2>
          <nav aria-label="Outras seções" className="flex flex-col">
            {secondaryItems.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring min-h-touch-min flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  <Icon className="text-tg-brand-text size-5 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  <ChevronRight className="text-muted-foreground size-4 shrink-0" />
                </Link>
              )
            })}
          </nav>
        </Card>
      ) : null}

      <SignOutCard />
    </div>
  )
}
