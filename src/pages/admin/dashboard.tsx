import { RefreshCw } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { toast } from 'sonner'

import { EditorialPageHeader } from '@/components/editorial-page-header'
import {
  ADMIN_NAV_ITEMS,
  sectionNumberFor,
} from '@/components/navigation/nav-items'
import { QueryErrorState } from '@/components/query-error-state'
import { Button } from '@/components/ui/button'
import type { AdminMetricsDto, ManagerMetricsDto } from '@/lib/api/metrics'
import {
  useAdminMetrics,
  useCurrentUser,
  useManagerMetrics,
} from '@/lib/api/queries'
import { cn } from '@/lib/utils'
import { DashboardMetricStrip } from '@/pages/admin/components/dashboard-metric-strip'
import {
  RankingChart,
  RankingChartSkeleton,
} from '@/pages/admin/components/ranking-chart'

function formatAccesses(value: number) {
  return `${value} ${value === 1 ? 'acesso' : 'acessos'}`
}

function formatReplays(value: number) {
  return `${value} ${value === 1 ? 'replay' : 'replays'}`
}

// mirrors AdminOverview / ManagerOverview; the role is unknown until /me
// answers, and the admin shape is the default guess
function DashboardSkeleton({ isManager }: { isManager: boolean }) {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-8">
      <span className="sr-only">Carregando as métricas…</span>
      <DashboardMetricStrip
        profile={isManager ? 'manager' : 'admin'}
        metrics={undefined}
      />
      {isManager ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <RankingChartSkeleton />
          <RankingChartSkeleton />
        </div>
      ) : (
        <RankingChartSkeleton />
      )}
    </div>
  )
}

function AdminOverview({ metrics }: { metrics: AdminMetricsDto }) {
  return (
    <>
      <DashboardMetricStrip profile="admin" metrics={metrics} />

      <RankingChart
        title="Quadras mais acessadas"
        description="As 5 quadras com mais downloads de replays."
        emptyMessage={
          metrics.totalCourts === 0
            ? 'Ainda não há quadras cadastradas no sistema.'
            : 'Nenhum replay foi baixado até agora. Os acessos aparecem aqui assim que alguém baixar um replay.'
        }
        items={metrics.mostAccessedCourts.map((court) => ({
          id: court.courtId,
          label: court.name,
          value: court.accesses,
        }))}
        formatValue={formatAccesses}
      />
    </>
  )
}

function ManagerOverview({ metrics }: { metrics: ManagerMetricsDto }) {
  return (
    <>
      <DashboardMetricStrip profile="manager" metrics={metrics} />

      <section className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <RankingChart
          title="Replays por quadra"
          description="Replays ativos em cada uma das suas quadras."
          emptyMessage="Você ainda não tem quadras cadastradas. Elas aparecem aqui assim que forem vinculadas à sua conta."
          items={metrics.courts.map((court) => ({
            id: court.id,
            label: court.name,
            value: court.replays,
          }))}
          formatValue={formatReplays}
        />
        <RankingChart
          title="Horários de pico"
          description="Os 5 horários com mais downloads nas suas quadras."
          emptyMessage="Nenhum replay das suas quadras foi baixado até agora. Os horários de pico aparecem depois dos primeiros downloads."
          items={metrics.peakHours.map((peak) => ({
            id: peak.hour,
            label: peak.hour,
            value: peak.accesses,
          }))}
          formatValue={formatAccesses}
        />
      </section>
    </>
  )
}

// tela dashboard: métricas do perfil logado
export function Dashboard() {
  const { data: currentUser } = useCurrentUser()
  const location = useLocation()
  const isAdmin = currentUser?.role === 'ADM'
  const adminMetrics = useAdminMetrics(isAdmin)
  const managerMetrics = useManagerMetrics(currentUser?.role === 'CLI')
  const metrics = isAdmin ? adminMetrics : managerMetrics
  const sectionNumber = sectionNumberFor(
    location.pathname,
    ADMIN_NAV_ITEMS,
    currentUser?.role,
  )

  async function handleRefresh() {
    const result = await metrics.refetch()
    if (result.isSuccess) {
      toast.success('Dados atualizados', {
        description: 'Painel sincronizado com o servidor.',
      })
    }
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <EditorialPageHeader
        compact
        kicker={isAdmin ? 'Operação · Sistema' : 'Operação · Suas quadras'}
        sectionNumber={sectionNumber}
        title={
          isAdmin
            ? 'O sistema inteiro, num relance.'
            : 'Suas quadras, num relance.'
        }
        description={
          isAdmin
            ? 'Quem entrou, quantas quadras há e quanto replay está no ar.'
            : 'Replays, patrocinadores e movimento nas quadras sob a sua gestão.'
        }
        secondaryAction={
          <Button
            variant="outline"
            disabled={metrics.isFetching}
            aria-busy={metrics.isFetching}
            onClick={() => void handleRefresh()}
          >
            <RefreshCw
              className={cn(
                'size-4 md:size-5',
                metrics.isFetching && 'animate-spin',
              )}
            />
            Atualizar
          </Button>
        }
      />

      {metrics.isPending ? (
        <DashboardSkeleton isManager={currentUser?.role === 'CLI'} />
      ) : metrics.isError ? (
        <QueryErrorState
          title="Não foi possível carregar as métricas"
          error={metrics.error}
          onRetry={() => void metrics.refetch()}
          isRetrying={metrics.isFetching}
        />
      ) : isAdmin && adminMetrics.data ? (
        <AdminOverview metrics={adminMetrics.data} />
      ) : managerMetrics.data ? (
        <ManagerOverview metrics={managerMetrics.data} />
      ) : null}
    </div>
  )
}
