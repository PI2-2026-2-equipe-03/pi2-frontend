import { toast } from 'sonner'

// shares the app link, never the media url: that one is pre-signed, expires
// and points outside the app. the detail route opens straight from a link.
export async function shareReplay(replayId: string, title: string) {
  const url = `${window.location.origin}/app/replays/${replayId}`

  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, url })
      return
    } catch (error) {
      // dismissing the sheet is a choice, not a failure
      if (error instanceof DOMException && error.name === 'AbortError') return
      // anything else (unsupported payload...) falls through to the clipboard
    }
  }

  try {
    await navigator.clipboard.writeText(url)
    toast.success('Link copiado')
  } catch {
    toast.error('Não foi possível copiar o link')
  }
}
