import {
  type OperationalMetric,
  OperationalMetricStrip,
} from '@/components/operational-metric-strip'

import type { SponsorOverview } from './sponsor-inventory-model'

type SponsorsOverviewStripProps = {
  /** null when the list failed: a dash, never a made-up zero */
  overview: SponsorOverview | null
  loading: boolean
}

// three numbers derived from the loaded sponsors; nothing here is a stored
// total. the value column is not summed: the contract does not say what period
// a value covers, so a sum would read as revenue it is not
export function SponsorsOverviewStrip({
  overview,
  loading,
}: SponsorsOverviewStripProps) {
  const metrics: OperationalMetric[] = [
    {
      id: 'sponsors',
      label: 'Patrocinadores',
      value: overview ? overview.sponsors : '—',
    },
    {
      id: 'covered',
      label: 'Quadras cobertas',
      value: overview ? overview.coveredCourts : '—',
      hint:
        !overview || overview.totalCourts === null
          ? undefined
          : `de ${overview.totalCourts} no seu acesso`,
    },
    {
      id: 'links',
      label: 'Vínculos com quadras',
      value: overview ? overview.links : '—',
      hint: overview ? 'patrocinador em quadra' : undefined,
    },
  ]

  return (
    <OperationalMetricStrip
      label="Panorama dos patrocinadores"
      metrics={metrics}
      loading={loading}
    />
  )
}
