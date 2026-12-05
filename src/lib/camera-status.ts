import type { CameraStatus } from '@/lib/types'

export type CameraStatusIcon = 'ativa' | 'inativa' | 'manutencao'

export type CameraStatusMeta = {
  label: string
  // names the glyph, not the component: the lib stays free of react
  icon: CameraStatusIcon
  // sentence for screen readers and tooltips, so the state is never color-only
  description: string
}

const META: Record<CameraStatus, CameraStatusMeta> = {
  ativa: {
    label: 'Ativa',
    icon: 'ativa',
    description: 'Câmera ativa, gravando os lances',
  },
  inativa: {
    label: 'Inativa',
    icon: 'inativa',
    description: 'Câmera inativa, não grava lances',
  },
  manutencao: {
    label: 'Manutenção',
    icon: 'manutencao',
    description: 'Câmera em manutenção, temporariamente fora do ar',
  },
}

// a status the backend adds later falls back to inactive instead of crashing
export function cameraStatusMeta(status: string): CameraStatusMeta {
  return META[status as CameraStatus] ?? META.inativa
}
