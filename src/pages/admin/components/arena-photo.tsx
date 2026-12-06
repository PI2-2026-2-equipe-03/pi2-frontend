import { useState } from 'react'

import { MediaPlaceholder } from '@/components/media-placeholder'
import type { Arena } from '@/lib/types'
import { cn } from '@/lib/utils'

type ArenaPhotoProps = {
  arena: Pick<Arena, 'nome' | 'fotoUrl'>
  className?: string
}

// arena photo -> brand cover. a url that fails to load (the seed points at
// hosts that do not exist) falls back instead of leaving a broken-image icon.
// decorative: the arena name always sits right beside it
export function ArenaPhoto({ arena, className }: ArenaPhotoProps) {
  const [failed, setFailed] = useState<readonly string[]>([])
  const src =
    arena.fotoUrl && !failed.includes(arena.fotoUrl) ? arena.fotoUrl : null

  if (!src) return <MediaPlaceholder kind="arena" className={className} />

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed((prev) => [...prev, src])}
      className={cn('size-full object-cover', className)}
    />
  )
}
