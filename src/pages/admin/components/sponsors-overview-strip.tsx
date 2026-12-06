import {
  type OperationalMetric,
  OperationalMetricStrip,
} from '@/components/operational-metric-strip'

import type { SponsorOverview } from './sponsor-inventory-model'

type SponsorsOverviewStripProps = {
  overview: SponsorOverview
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
    { id: 'sponsors', label: 'Patrocinadores', value: overview.sponsors },
    {
      id: 'covered',
      label: 'Quadras cobertas',
      value: overview.coveredCourts,
      hint:
        overview.totalCourts === null
          ? undefined
          : `de ${overview.totalCourts} no seu acesso`,
    },
    {
      id: 'links',
      label: 'Vínculos com quadras',
      value: overview.links,
      hint: 'patrocinador em quadra',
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
