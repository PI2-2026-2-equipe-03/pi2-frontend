import {
  type OperationalMetric,
  OperationalMetricStrip,
} from '@/components/operational-metric-strip'

import type { RequestCounts } from './request-queue-model'

// the pending count leads: it is what is left to decide
export function RequestsOverviewStrip({
  counts,
  loading,
}: {
  counts: RequestCounts
  loading: boolean
}) {
  const metrics: OperationalMetric[] = [
    {
      id: 'pending',
      label: 'Para decidir',
      value: counts.PENDING,
      hint: counts.PENDING === 0 ? 'fila em dia' : 'aguardando análise',
    },
    { id: 'approved', label: 'Aprovadas', value: counts.APPROVED },
    { id: 'rejected', label: 'Recusadas', value: counts.REJECTED },
  ]
  return (
    <OperationalMetricStrip
      label="Panorama das solicitações"
      metrics={metrics}
      loading={loading}
    />
  )
}
