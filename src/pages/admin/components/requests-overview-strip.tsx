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
  /** null when the list failed: a dash, never a made-up "all clear" */
  counts: RequestCounts | null
  loading: boolean
}) {
  const metrics: OperationalMetric[] = [
    {
      id: 'pending',
      label: 'Para decidir',
      value: counts ? counts.PENDING : '—',
      hint: counts
        ? counts.PENDING === 0
          ? 'fila em dia'
          : 'aguardando análise'
        : undefined,
    },
    {
      id: 'approved',
      label: 'Aprovadas',
      value: counts ? counts.APPROVED : '—',
    },
    {
      id: 'rejected',
      label: 'Recusadas',
      value: counts ? counts.REJECTED : '—',
    },
  ]
  return (
    <OperationalMetricStrip
      label="Panorama das solicitações"
      metrics={metrics}
      loading={loading}
    />
  )
}
