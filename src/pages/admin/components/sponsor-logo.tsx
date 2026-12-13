import { useState } from 'react'

import { cn } from '@/lib/utils'

type SponsorLogoProps = {
  nome: string
  fotoUrl: string | null
  className?: string
}

function initials(nome: string) {
  return nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')
}

// os logos do seed apontam para example.com, então url quebrada é o caso
// comum: cai nas iniciais locais em vez do ícone de imagem quebrada.
// we use a single render path: initials as the stable content, with the image
// fading in on top only after it successfully loads. this eliminates the flash
// of initials -> image -> initials when the URL is broken.
export function SponsorLogo({ nome, fotoUrl, className }: SponsorLogoProps) {
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)

  // no URL or known broken URL: show initials immediately
  if (!fotoUrl || imageError) {
    return (
      <span
        className={cn(
          'bg-tg-brand-yellow/20 text-tg-brand-text dark:text-foreground inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-semibold',
          className,
        )}
        aria-hidden="true"
      >
        {initials(nome)}
      </span>
    )
  }

  return (
    <span
      className={cn(
        'bg-tg-brand-yellow/20 text-tg-brand-text dark:text-foreground relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-semibold',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center"
      >
        {initials(nome)}
      </span>
      <img
        src={fotoUrl}
        alt=""
        loading="lazy"
        onLoad={() => setImageLoaded(true)}
        onError={() => setImageError(true)}
        className={cn(
          'size-full object-cover transition-opacity duration-150',
          imageLoaded ? 'opacity-100' : 'opacity-0',
        )}
        aria-hidden="true"
      />
    </span>
  )
}
