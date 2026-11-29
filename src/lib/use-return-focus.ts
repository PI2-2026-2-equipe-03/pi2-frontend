import { type RefObject, useCallback, useRef } from 'react'

// the delete dialog is controlled and has no radix trigger, so radix has
// nowhere to return focus to and it would fall to <body>. remember who opened
// it instead; when that element is gone (the row was deleted) use the fallback.
export function useReturnFocus(fallback: RefObject<HTMLElement | null>) {
  const opener = useRef<HTMLElement | null>(null)

  const capture = useCallback(() => {
    const active = document.activeElement
    opener.current = active instanceof HTMLElement ? active : null
  }, [])

  const restore = useCallback(
    (event: Event) => {
      event.preventDefault()
      const target = opener.current?.isConnected
        ? opener.current
        : fallback.current
      target?.focus()
      opener.current = null
    },
    [fallback],
  )

  return { capture, restore }
}
