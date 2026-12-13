import { useState } from 'react'

import { MediaPlaceholder } from '@/components/media-placeholder'
import { cn } from '@/lib/utils'

type ReplayThumbProps = {
  src: string
  poster?: string
  className?: string
  placeholderClassName?: string
  alt?: string
  'aria-hidden'?: boolean
}

// a capa é a miniatura enviada pelo agente. sem ela (ou se falhar) o próprio
// vídeo serve de capa: preload=metadata baixa só o cabeçalho e o fragmento #t
// pinta um frame, sem puxar o arquivo inteiro.
export function ReplayThumb({
  src,
  poster,
  className,
  placeholderClassName,
  alt = '',
  'aria-hidden': ariaHidden = true,
}: ReplayThumbProps) {
  // guarda a URL que falhou, não um booleano: a URL assinada muda a cada
  // refetch e o card precisa tentar de novo
  const [failedPoster, setFailedPoster] = useState('')
  const [failedSrc, setFailedSrc] = useState('')

  if (poster && poster !== failedPoster) {
    return (
      <img
        src={poster}
        alt={alt}
        aria-hidden={ariaHidden}
        loading="lazy"
        onError={() => setFailedPoster(poster)}
        className={className}
      />
    )
  }

  if (!src || src === failedSrc) {
    return (
      <MediaPlaceholder
        kind="replay"
        className={cn(className, placeholderClassName)}
      />
    )
  }

  return (
    <video
      src={`${src}#t=0.1`}
      preload="metadata"
      muted
      playsInline
      tabIndex={-1}
      aria-hidden={ariaHidden}
      onError={() => setFailedSrc(src)}
      className={className}
    />
  )
}
