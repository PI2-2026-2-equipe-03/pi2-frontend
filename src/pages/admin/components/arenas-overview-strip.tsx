import {
  type OperationalMetric,
  OperationalMetricStrip,
} from '@/components/operational-metric-strip'

export type ArenasOverview = {
  arenas: number
  cities: number
  // null for a role that cannot see agents (the CLI), or while they load
  withToken: number | null
  withoutToken: number | null
}

type ArenasOverviewStripProps = {
  overview: ArenasOverview
  loading: boolean
}

// numbers come from the unfiltered arena list, so searching does not change the
// panorama. the agent counts cover the page on screen only (the agent route is
// paginated) and say so: the token state is what the arena last reported, not a
// live reading
export function ArenasOverviewStrip({
  overview,
  loading,
}: ArenasOverviewStripProps) {
  const metrics: OperationalMetric[] = [
    { id: 'arenas', label: 'Arenas cadastradas', value: overview.arenas },
    { id: 'cities', label: 'Cidades atendidas', value: overview.cities },
  ]
  if (overview.withToken !== null && overview.withoutToken !== null) {
    metrics.push(
      {
        id: 'with-token',
        label: 'Com token do agente',
        value: overview.withToken,
        hint: 'nesta página',
      },
      {
        id: 'without-token',
        label: 'Sem token',
        value: overview.withoutToken,
        hint: 'nesta página',
      },
    )
  }

  return (
    <OperationalMetricStrip
      label="Panorama das arenas e dos agentes"
      metrics={metrics}
      loading={loading}
    />
  )
}
