import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/empty-state'
import { QueryErrorState } from '@/components/query-error-state'
import { RouteFallback } from '@/components/route-fallback'
import { Button } from '@/components/ui/button'
import { useCurrentUser } from '@/lib/api/queries'
import { useSessionGuard } from '@/lib/auth/session'
import { FORBIDDEN_MESSAGE } from '@/lib/errors'
import type { UserRole } from '@/lib/types'

type RequireRoleProps = {
  roles: readonly UserRole[]
  children: ReactNode
  // what shows while the session and /me are still being asked. the default is
  // the full-page one; a route that already sits inside a layout passes its own
  fallback?: ReactNode
}

function GuardScreen({ children }: { children: ReactNode }) {
  return (
    <div className="bg-background text-foreground flex min-h-svh items-center justify-center p-4">
      {children}
    </div>
  )
}

// só adapta a interface: quem autoriza de verdade é o backend, em cada rota.
// na dúvida nega: sem perfil confirmado, o conteúdo protegido não é montado.
export function RequireRole({
  roles,
  children,
  fallback = <RouteFallback />,
}: RequireRoleProps) {
  const { data: session, isPending } = useSessionGuard()
  const currentUser = useCurrentUser(Boolean(session))

  // not null: a blank page here read as a broken screen on a slow connection
  if (isPending || !session || currentUser.isPending) return fallback

  if (currentUser.isError) {
    return (
      <GuardScreen>
        <QueryErrorState
          title="Não foi possível verificar seu acesso"
          error={currentUser.error}
          onRetry={() => void currentUser.refetch()}
          isRetrying={currentUser.isFetching}
        />
      </GuardScreen>
    )
  }

  if (!roles.includes(currentUser.data.role)) {
    return (
      <GuardScreen>
        <EmptyState
          ilustracao="acesso-negado"
          title="Acesso não permitido"
          description={FORBIDDEN_MESSAGE}
          action={
            <Button asChild variant="brandOutline">
              <Link to="/app">Voltar para o início</Link>
            </Button>
          }
        />
      </GuardScreen>
    )
  }

  return children
}
