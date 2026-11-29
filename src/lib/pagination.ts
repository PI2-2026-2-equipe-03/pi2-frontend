import { parseAsInteger, useQueryState } from 'nuqs'
import { useEffect, useMemo, useState } from 'react'

export const DEFAULT_PAGE_SIZE = 12

type UsePaginationOptions<T> = {
  // in-memory mode: sliced here. in server mode these already are the page
  items: readonly T[]
  pageSize?: number
  // quando passado, lê/escreve a página corrente na URL (ex. 'page')
  pageParam?: string
  /**
   * server mode: the api paginates, so `items` is the page it returned and is
   * not sliced. a number is the api's `totalPages`; `null` means "server mode,
   * not known yet" and keeps the page from being clamped (and the url from
   * being rewritten) before the first response. leave it out to paginate
   * `items` in memory.
   */
  totalPages?: number | null
}

export type UsePaginationResult<T> = {
  page: number
  totalPages: number
  pageItems: T[]
  pageSize: number
  canPrev: boolean
  canNext: boolean
  setPage: (next: number) => void
  reset: () => void
}

function clampPage(page: number, total: number): number {
  if (total <= 1) return 1
  if (page < 1) return 1
  if (page > total) return total
  return page
}

// the page the url asks for, before any clamping. a server-paginated screen
// needs it to build the request, which has to happen before totalPages exists
export function useRequestedPage(pageParam: string): number {
  const [requested] = useQueryState(pageParam, parseAsInteger.withDefault(1))
  return requested >= 1 ? requested : 1
}

export function usePagination<T>({
  items,
  pageSize = DEFAULT_PAGE_SIZE,
  pageParam,
  totalPages: serverTotalPages,
}: UsePaginationOptions<T>): UsePaginationResult<T> {
  const [internalPage, setInternalPage] = useState(1)
  const [urlPage, setUrlPage] = useQueryState(pageParam ?? '__nop', {
    defaultValue: '1',
  })

  const isServerMode = serverTotalPages !== undefined
  const isTotalKnown = !isServerMode || serverTotalPages !== null
  const totalPages = isServerMode
    ? Math.max(1, serverTotalPages ?? 1)
    : Math.max(1, Math.ceil(items.length / pageSize))

  const raw = pageParam ? Number(urlPage) || 1 : internalPage
  const page = isTotalKnown ? clampPage(raw, totalPages) : Math.max(1, raw)

  // mantém a URL sincronizada caso a página clampada diverja do bruto (ex. depois
  // de um filtro que encolheu totalPages).
  useEffect(() => {
    if (!pageParam || !isTotalKnown) return
    if (String(page) !== urlPage) {
      setUrlPage(page === 1 ? null : String(page))
    }
  }, [isTotalKnown, page, pageParam, setUrlPage, urlPage])

  const pageItems = useMemo(() => {
    if (isServerMode) return [...items]
    const start = (page - 1) * pageSize
    return items.slice(start, start + pageSize)
  }, [isServerMode, items, page, pageSize])

  function setPage(next: number): void {
    const clamped = isTotalKnown
      ? clampPage(next, totalPages)
      : Math.max(1, next)
    if (pageParam) {
      setUrlPage(clamped === 1 ? null : String(clamped))
    } else {
      setInternalPage(clamped)
    }
  }

  function reset(): void {
    setPage(1)
  }

  return {
    page,
    totalPages,
    pageItems,
    pageSize,
    canPrev: page > 1,
    canNext: page < totalPages,
    setPage,
    reset,
  }
}
