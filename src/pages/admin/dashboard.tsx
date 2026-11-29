import {
  Activity,
  Clock,
  LayoutGrid,
  Megaphone,
  RefreshCw,
  Users,
  Video,
} from 'lucide-react'
import { toast } from 'sonner'

import { QueryErrorState } from '@/components/query-error-state'
import { Button } from '@/components/ui/button'
import type { AdminMetricsDto, ManagerMetricsDto } from '@/lib/api/metrics'
import {
  useAdminMetrics,
  useCurrentUser,
  useManagerMetrics,
} from '@/lib/api/queries'
import { cn } from '@/lib/utils'
import {
  RankingChart,
  RankingChartSkeleton,
} from '@/pages/admin/components/ranking-chart'
import { StatCard, StatCardSkeleton } from '@/pages/admin/components/stat-card'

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
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {Array.from({ length: 3 }, (_, index) => (
          <StatCardSkeleton key={index} />
        ))}
      </div>
      {isManager ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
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
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard
          title="Usuários ativos"
          value={metrics.activeUsers}
          hint="com sessão válida agora"
          icon={Users}
        />
        <StatCard
          title="Quadras"
          value={metrics.totalCourts}
          icon={LayoutGrid}
        />
        <StatCard
          title="Replays ativos"
          value={metrics.totalReplays}
          hint="ainda não expirados"
          icon={Video}
        />
      </section>

      <RankingChart
        icon={Activity}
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
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard
          title="Replays ativos"
          value={metrics.totalReplays}
          hint="ainda não expirados"
          icon={Video}
        />
        <StatCard
          title="Patrocinadores"
          value={metrics.totalSponsors}
          icon={Megaphone}
        />
        <StatCard
          title="Quadras"
          value={metrics.courts.length}
          icon={LayoutGrid}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RankingChart
          icon={Activity}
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
          icon={Clock}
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
  const isAdmin = currentUser?.role === 'ADM'
  const adminMetrics = useAdminMetrics(isAdmin)
  const managerMetrics = useManagerMetrics(currentUser?.role === 'CLI')
  const metrics = isAdmin ? adminMetrics : managerMetrics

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
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-tg-brand-text text-2xl font-bold md:text-3xl">
            {isAdmin ? 'Painel administrativo' : 'Painel do gestor'}
          </h1>
          <p className="text-tg-brand-text font-medium">
            {isAdmin
              ? 'Visão geral do sistema repeteco'
              : 'Visão geral das suas quadras'}
          </p>
        </div>
        <Button
          variant="brandOutline"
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
      </header>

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
