import { QueryClient } from '@tanstack/react-query'

import { isClientError } from '@/lib/errors'

// erro 4xx não se resolve repetindo: só atrasaria o tratamento de 401/403 e
// reenviaria mutations recusadas.
function retryUpTo(limit: number) {
  return (failureCount: number, error: unknown) =>
    !isClientError(error) && failureCount < limit
}

// cache de 5 min alinhado com o rnf-03 (resposta rápida)
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      retry: retryUpTo(3),
    },
    mutations: {
      retry: retryUpTo(1),
    },
  },
})

// every screen read fails fast: with the default 3 retries (1s + 2s + 4s of
// backoff) an API error took 11s to show up behind a skeleton, and /me, the
// metrics, sponsors and cameras were still at ~9s. one retry still absorbs a
// blip and the error state has its own "tentar novamente". still goes through
// retryUpTo, so a 4xx is never retried.
const SCREEN_READ_RETRIES = 1
const SCREEN_READ_KEYS = [
  ['arenas'],
  ['quadras'],
  ['replays'],
  ['me'],
  ['cameras'],
  ['patrocinadores'],
  ['metrics'],
]
for (const queryKey of SCREEN_READ_KEYS) {
  queryClient.setQueryDefaults(queryKey, {
    retry: retryUpTo(SCREEN_READ_RETRIES),
  })
}
