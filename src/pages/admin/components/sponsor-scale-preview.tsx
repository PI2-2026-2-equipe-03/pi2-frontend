import { LOGO_OPACITY, logoSlots, OUTPUT } from '@/lib/composition-geometry'

type SponsorScalePreviewProps = {
  // url já resolvida; vazio = usa o card de exemplo
  logoUrl: string
  scale: number
}

const pctX = (n: number) => `${(n / OUTPUT.width) * 100}%`
const pctY = (n: number) => `${(n / OUTPUT.height) * 100}%`

// card do estudo das artes (placeholder-proporcao): 380x130, texto de 44px.
// o agente encaixa a logo na caixa sem distorcer; como o card é mais largo
// que a caixa, quem limita é a largura
const EXAMPLE_ASPECT = 380 / 130
const EXAMPLE_FONT_PCT = (44 / 380) * 100

// mesma geometria da prévia do editor de enquadramento: uma logo sozinha
// ocupa a célula central da faixa de logos, encolhida pela escala
export function SponsorScalePreview({
  logoUrl,
  scale,
}: SponsorScalePreviewProps) {
  const [slot] = logoSlots(1)
  const isExample = !logoUrl
  const boxWidth = slot.boxWidth * scale
  const boxHeight = slot.boxHeight * scale
  const width = isExample
    ? Math.min(boxWidth, boxHeight * EXAMPLE_ASPECT)
    : boxWidth
  const height = isExample ? width / EXAMPLE_ASPECT : boxHeight
  const placement = {
    left: pctX(slot.cx - width / 2),
    top: pctY(slot.cy - height / 2),
    width: pctX(width),
    height: pctY(height),
    opacity: LOGO_OPACITY,
  }

  return (
    <figure className="flex flex-col items-center gap-1.5">
      <div
        aria-hidden="true"
        className="border-border relative aspect-[9/16] w-full max-w-44 overflow-hidden rounded-md border bg-[#0b2a75]"
      >
        <img
          src="/placeholder/default-placeholder.png"
          alt=""
          draggable={false}
          className="absolute inset-0 size-full object-fill"
        />
        {isExample ? (
          <div
            className="@container absolute flex items-center justify-center bg-white"
            style={placement}
          >
            <span
              className="font-semibold whitespace-nowrap text-[#0b2a75]"
              style={{ fontSize: `${EXAMPLE_FONT_PCT}cqw` }}
            >
              patrocinador
            </span>
          </div>
        ) : (
          <img
            src={logoUrl}
            alt=""
            draggable={false}
            className="absolute object-contain"
            style={placement}
          />
        )}
      </div>
      <figcaption className="text-muted-foreground text-center text-xs text-pretty">
        {isExample
          ? 'Exemplo ilustrativo. Envie a logo para ver a sua.'
          : 'Prévia aproximada: o replay final é gerado pelo agente.'}
      </figcaption>
    </figure>
  )
}
