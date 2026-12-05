import { cn } from '@/lib/utils'

type CourtGraphicProps = {
  className?: string
  /**
   * final art. while it does not exist the component draws the placeholder
   * below. expected path: /grafismos/quadra-areia.svg (see
   * docs/design/briefings/grafismo-quadra-areia.md). never point this at the
   * placeholder export: the temporary drawing must not become the final file.
   */
  src?: string
}

// placeholder for the sand-court graphic: official 16 x 8 m beach volleyball
// markings (outline, net line, the two 3 m attack lines) and a center mark.
// it is a drawing of a court, not a map of anything: no player positions, no
// heat, nothing that reads as data. the lines are decorative, so they sit
// below the 3:1 non-text contrast on purpose and are hidden from readers.
export function CourtGraphic({ className, src }: CourtGraphicProps) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className={cn('block h-auto w-full select-none', className)}
        draggable={false}
      />
    )
  }

  return (
    <svg
      viewBox="0 0 320 168"
      aria-hidden="true"
      focusable="false"
      className={cn('text-tg-brand-text block h-auto w-full', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      vectorEffect="non-scaling-stroke"
    >
      {/* boundary */}
      <rect x="8" y="12" width="304" height="144" rx="2" opacity="0.55" />
      {/* attack lines, 3 m from the net */}
      <path d="M112 12 V156 M208 12 V156" opacity="0.35" />
      {/* net: the strongest line, it is where the point is decided */}
      <path d="M160 0 V168" strokeWidth={2.5} opacity="0.7" />
      {/* center mark and its ring */}
      <circle cx="160" cy="84" r="22" opacity="0.4" strokeDasharray="3 5" />
      <circle cx="160" cy="84" r="2.5" fill="currentColor" opacity="0.7" />
      {/* tick marks on the sidelines, every 2 m */}
      <path
        d="M8 12 v-5 M8 156 v5 M312 12 v-5 M312 156 v5 M60 12 v-5 M260 12 v-5 M60 156 v5 M260 156 v5"
        opacity="0.35"
      />
    </svg>
  )
}
