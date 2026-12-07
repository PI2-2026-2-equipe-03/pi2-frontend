import type { CSSProperties } from 'react'
import type { ExternalToast } from 'sonner'

// a barra de vida útil é CSS e não lê o duration do sonner: toda duração
// diferente da padrão (4s) passa por aqui, ou a barra acaba antes do toast
export function toastLifetime(
  ms: number,
): Pick<ExternalToast, 'duration' | 'style'> {
  return {
    duration: ms,
    style: { '--tg-toast-life': `${ms}ms` } as CSSProperties,
  }
}

// prazo de um timer próprio (ex.: a janela do desfazer): o sonner não fecha o
// toast, e a barra não pausa no hover porque esse timer também não pausa
export function externalToastLifetime(
  ms: number,
): Pick<ExternalToast, 'duration' | 'style' | 'className'> {
  return {
    duration: Infinity,
    className: 'tg-toast-external',
    style: { '--tg-toast-life': `${ms}ms` } as CSSProperties,
  }
}
