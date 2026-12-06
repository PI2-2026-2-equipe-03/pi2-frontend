import { useState } from 'react'

import { MediaPlaceholder } from '@/components/media-placeholder'
import type { Arena, Quadra } from '@/lib/types'
import { cn } from '@/lib/utils'

type CourtPhotoProps = {
  quadra: Pick<Quadra, 'nome' | 'fotoUrl'>
  arena: Pick<Arena, 'nome' | 'fotoUrl'> | null
  /** decorative when the name sits right beside it (list, gallery) */
  informative?: boolean
  className?: string
  loading?: 'lazy' | 'eager'
}

// court photo -> arena photo -> brand illustration. a url that fails to load
// (the seed points at hosts that do not exist) drops to the next candidate
// instead of leaving a broken-image icon.
export function CourtPhoto({
  quadra,
  arena,
  informative = false,
  className,
  loading = 'lazy',
}: CourtPhotoProps) {
  const [failed, setFailed] = useState<readonly string[]>([])

  const candidates = [
    quadra.fotoUrl ? { src: quadra.fotoUrl, owner: 'quadra' as const } : null,
    arena?.fotoUrl ? { src: arena.fotoUrl, owner: 'arena' as const } : null,
  ].filter((item) => item !== null)
  const current = candidates.find((item) => !failed.includes(item.src))

  if (!current) {
    return <MediaPlaceholder kind="quadra" className={className} />
  }

  const alt = informative
    ? current.owner === 'quadra'
      ? `Foto de ${quadra.nome}`
      : `Foto da arena ${arena?.nome ?? ''}`.trim()
    : ''

  return (
    <img
      src={current.src}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailed((prev) => [...prev, current.src])}
      className={cn('size-full object-cover', className)}
    />
  )
}
