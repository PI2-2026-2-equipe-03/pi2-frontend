import { useEffect, useState } from 'react'

// delays what goes to the api, never what the user sees: the input and the url
// keep the live value, only the request waits
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(id)
  }, [value, delayMs])

  return debounced
}
