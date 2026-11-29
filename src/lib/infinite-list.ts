import { useInfiniteQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useRef } from 'react'

import type { PaginatedResponse } from '@/lib/api/pagination'

// every page boundary of the infinite lists lives in this file: the api
// paginates and `getNextPageParam` reads the `pagination` it sends back, so no
// screen knows how pages are cut.
export const INFINITE_PAGE_SIZE = 6

type UseServerInfiniteListOptions<TDto, TItem> = {
  /**
   * must carry every filter that changes what the api returns: each
   * combination gets its own cache entry, which also brings the loaded pages
   * back whole after the detail screen unmounts the list, and a filter change
   * starts over at page 1.
   */
  queryKey: readonly unknown[]
  fetchPage: (page: number) => Promise<PaginatedResponse<TDto>>
  select: (dto: TDto) => TItem
  enabled?: boolean
}

export type UseServerInfiniteListResult<TItem> = {
  items: TItem[]
  total: number
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isPending: boolean
  isError: boolean
  error: unknown
  isRefetching: boolean
  loadedPages: number
  fetchNextPage: () => void
  refetch: () => void
}

export function useServerInfiniteList<TDto, TItem>({
  queryKey,
  fetchPage,
  select,
  enabled = true,
}: UseServerInfiniteListOptions<
  TDto,
  TItem
>): UseServerInfiniteListResult<TItem> {
  const query = useInfiniteQuery({
    queryKey,
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    getNextPageParam: ({ pagination }) =>
      pagination.currentPage < pagination.totalPages
        ? pagination.currentPage + 1
        : undefined,
  })

  const items = useMemo(
    () => query.data?.pages.flatMap((page) => page.data.map(select)) ?? [],
    [query.data, select],
  )

  // stable identity: the scroll sentinel observes on this callback, and a new
  // function every render would tear the observer down and rebuild it
  const live = useRef(query)
  live.current = query
  const fetchNextPage = useCallback(() => {
    const current = live.current
    if (current.hasNextPage && !current.isFetchingNextPage) {
      void current.fetchNextPage()
    }
  }, [])
  const refetch = useCallback(() => {
    void live.current.refetch()
  }, [])

  return {
    items,
    total: query.data?.pages[0]?.pagination.total ?? 0,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    isRefetching: query.isRefetching,
    loadedPages: query.data?.pages.length ?? 0,
    fetchNextPage,
    refetch,
  }
}
