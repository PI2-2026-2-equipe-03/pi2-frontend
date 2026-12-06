import {
  type OperationalMetric,
  OperationalMetricStrip,
} from '@/components/operational-metric-strip'
import type { AdminMetricsDto, ManagerMetricsDto } from '@/lib/api/metrics'

type DashboardMetricStripProps =
  | { profile: 'admin'; metrics: AdminMetricsDto | undefined }
  | { profile: 'manager'; metrics: ManagerMetricsDto | undefined }

// each label states what its query counts. "activeUsers" is
// count(distinct userId) over sessions with expiresAt > now(); since F7-04 a
// session lasts 30 days, so it is no longer "online now" and the window must
// be said. updatedAt only moves once a day, so presence cannot be derived.
function adminMetrics(
  metrics: AdminMetricsDto | undefined,
): OperationalMetric[] {
  return [
    {
      id: 'sessions',
      label: 'Contas com sessão válida',
      value: metrics?.activeUsers ?? 0,
      hint: 'sessão dura 30 dias, não é presença',
    },
    {
      id: 'courts',
      label: 'Quadras',
      value: metrics?.totalCourts ?? 0,
      hint: 'cadastradas no sistema',
    },
    {
      id: 'replays',
      label: 'Replays ativos',
      value: metrics?.totalReplays ?? 0,
      hint: 'ainda não expirados',
    },
  ]
}

function managerMetrics(
  metrics: ManagerMetricsDto | undefined,
): OperationalMetric[] {
  return [
    {
      id: 'replays',
      label: 'Replays ativos',
      value: metrics?.totalReplays ?? 0,
      hint: 'ainda não expirados',
    },
    {
      id: 'sponsors',
      label: 'Patrocinadores',
      value: metrics?.totalSponsors ?? 0,
    },
    {
      id: 'courts',
      label: 'Quadras',
      value: metrics?.courts.length ?? 0,
      hint: 'vinculadas à sua conta',
    },
  ]
}

// the operational strip of the panel; the box is kept while loading
export function DashboardMetricStrip(props: DashboardMetricStripProps) {
  const metrics =
    props.profile === 'admin'
      ? adminMetrics(props.metrics)
      : managerMetrics(props.metrics)

  return (
    <OperationalMetricStrip
      label={
        props.profile === 'admin'
          ? 'Panorama do sistema'
          : 'Panorama das suas quadras'
      }
      metrics={metrics}
      loading={props.metrics === undefined}
      // the editorial header already draws the rule above
      className="-mt-4 border-t-0"
    />
  )
}
