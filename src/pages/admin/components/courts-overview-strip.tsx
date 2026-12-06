import {
  type OperationalMetric,
  OperationalMetricStrip,
} from '@/components/operational-metric-strip'

import type { CourtOverview } from './court-inventory-model'

type CourtsOverviewStripProps = {
  overview: CourtOverview
  loading: boolean
}

// four numbers derived from the loaded courts and cameras, in a typographic
// strip. the hints keep the two domains apart: a court is available or not, a
// camera is active, inactive or in maintenance, and "active" is the registered
// status, not proof that it is transmitting.
export function CourtsOverviewStrip({
  overview,
  loading,
}: CourtsOverviewStripProps) {
  const metrics: OperationalMetric[] = [
    {
      id: 'courts',
      label: 'Quadras cadastradas',
      value: overview.courts,
    },
    {
      id: 'active-cameras',
      label: 'Câmeras ativas',
      value: overview.activeCameras,
      hint: 'status cadastrado',
    },
    {
      id: 'maintenance-cameras',
      label: 'Câmeras em manutenção',
      value: overview.maintenanceCameras,
    },
    {
      id: 'unavailable-courts',
      label: 'Quadras indisponíveis',
      value: overview.unavailableCourts,
      hint: 'marcadas como indisponíveis',
    },
  ]

  return (
    <OperationalMetricStrip
      label="Panorama das quadras e câmeras"
      metrics={metrics}
      loading={loading}
    />
  )
}
