import { useState } from 'react'

import { Ilustracao } from '@/components/ilustracao'

type ReplayPlayerProps = {
  src: string
  poster?: string
  label: string
  className?: string
  onMetadata?: (meta: {
    width: number
    height: number
    duration: number
  }) => void
}

// controls nativos de propósito: o browser já entrega fullscreen, PiP e atalhos
export function ReplayPlayer({
  src,
  poster,
  label,
  className,
  onMetadata,
}: ReplayPlayerProps) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div className="flex size-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-white/80">
        <Ilustracao nome="video-indisponivel" className="w-44 sm:w-52" />
        <p>O arquivo deste replay não está disponível para reprodução.</p>
      </div>
    )
  }

  return (
    <video
      src={src}
      poster={poster || undefined}
      title={label}
      controls
      playsInline
      preload="metadata"
      onError={() => setFailed(true)}
      onLoadedMetadata={(event) => {
        const video = event.currentTarget
        onMetadata?.({
          width: video.videoWidth,
          height: video.videoHeight,
          duration: Math.round(video.duration),
        })
      }}
      className={className}
    />
  )
}
