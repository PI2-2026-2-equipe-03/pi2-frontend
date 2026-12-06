import type { CameraStatus } from '@/lib/types'

export type CameraStatusIcon = 'ativa' | 'inativa' | 'manutencao'

export type CameraStatusMeta = {
  label: string
  // names the glyph, not the component: the lib stays free of react
  icon: CameraStatusIcon
  // sentence for screen readers and tooltips, so the state is never color-only.
  // it describes the REGISTERED status only: the schema has no live capture or
  // streaming state, so wording like "recording" or "off the air" would assert
  // something the data cannot back
  description: string
}

const META: Record<CameraStatus, CameraStatusMeta> = {
  ativa: {
    label: 'Ativa',
    icon: 'ativa',
    description: 'Câmera cadastrada como ativa',
  },
  inativa: {
    label: 'Inativa',
    icon: 'inativa',
    description: 'Câmera cadastrada como inativa',
  },
  manutencao: {
    label: 'Manutenção',
    icon: 'manutencao',
    description: 'Câmera cadastrada em manutenção',
  },
}

// a status the backend adds later falls back to inactive instead of crashing
export function cameraStatusMeta(status: string): CameraStatusMeta {
  return META[status as CameraStatus] ?? META.inativa
}
