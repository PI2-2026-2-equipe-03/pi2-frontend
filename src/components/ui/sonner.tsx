import { useTheme } from 'next-themes'
import { type CSSProperties, useSyncExternalStore } from 'react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

import {
  IconeAviso,
  IconeErro,
  IconeInfo,
  IconeSucesso,
} from '@/components/repeteco-icons'
import { RepetecoLoader } from '@/components/repeteco-loader'
import { cn } from '@/lib/utils'

// top-positioned toasts start under the sticky header: with the default 24px
// they covered the theme toggle and the avatar. it lives here, not in app.tsx,
// so the app root keeps only the bottom offsets it computes
const TOAST_TOP_OFFSET = 'calc(var(--tg-header-height) + 16px)'

function subscribeVisibility(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange)
  return () => document.removeEventListener('visibilitychange', onChange)
}

// o sonner pausa o timer com a aba oculta; a barra de vida útil (CSS) precisa
// da mesma pausa. a pausa do hover vem do :hover da pilha, em style.css
function useDocumentHidden() {
  return useSyncExternalStore(
    subscribeVisibility,
    () => document.hidden,
    () => false,
  )
}

const Toaster = ({ offset, className, ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme()
  const documentHidden = useDocumentHidden()
  const offsetWithHeader: ToasterProps['offset'] =
    offset !== null && typeof offset === 'object'
      ? { top: TOAST_TOP_OFFSET, ...offset }
      : (offset ?? { top: TOAST_TOP_OFFSET })

  return (
    <Sonner
      theme={theme as ToasterProps['theme']}
      // barras, animações e cores por estado vivem em style.css (bloco toasts)
      className={cn(
        'toaster group',
        documentHidden && 'tg-toaster-paused',
        className,
      )}
      offset={offsetWithHeader}
      // ícones da marca; o loader fica sem rótulo porque o próprio toast já é anunciado
      icons={{
        success: <IconeSucesso className="size-4.5" />,
        info: <IconeInfo className="size-4.5" />,
        warning: <IconeAviso className="size-4.5" />,
        error: <IconeErro className="size-4.5" />,
        loading: <RepetecoLoader className="size-4" label="" />,
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
        } as CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
