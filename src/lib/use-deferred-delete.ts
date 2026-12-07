import {
  type QueryClient,
  type QueryKey,
  useQueryClient,
} from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { toast } from 'sonner'

import { getApiErrorMessage, isForbiddenError } from '@/lib/errors'
import { externalToastLifetime, toastLifetime } from '@/lib/toast-lifetime'
import type { Id } from '@/lib/types'

// how long "Desfazer" stays available before the DELETE is really sent
export const UNDO_WINDOW_MS = 5000

type ListCache = { data: { id: Id }[] }

// one per cache entry the row left; a domain can have several (one per filter
// combination), so the restore has to go back to each of them
type Removed = { queryKey: QueryKey; item: { id: Id }; index: number }

type Entry = {
  listKey: QueryKey
  id: Id
  owner: symbol
  // 'sending' keeps the entry visible to reapplyPending until the request
  // settles, so a refetch in that gap cannot bring the row back
  state: 'waiting' | 'sending'
  timer: ReturnType<typeof setTimeout> | undefined
  run: () => Promise<void>
}

// pending deletes live at module level on purpose: the timer must survive the
// screen unmounting, and the unmount cleanup needs to find it to flush it.
const pending = new Map<string, Entry>()

// not every entry under a prefix is a list: detail and infinite queries share
// prefixes like ['replays'] and have another shape, so leave those alone
function isListCache(value: unknown): value is ListCache {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as { data?: unknown }).data)
  )
}

// matches by prefix, like invalidateQueries: setQueryData alone is exact-key,
// and the list keys carry params (['quadras', 'list', params])
function removeFromLists(
  queryClient: QueryClient,
  listKey: QueryKey,
  id: Id,
): Removed[] {
  const removed: Removed[] = []
  for (const [queryKey, old] of queryClient.getQueriesData({
    queryKey: listKey,
  })) {
    if (!isListCache(old)) continue
    const index = old.data.findIndex((item) => item.id === id)
    if (index === -1) continue
    removed.push({ queryKey, item: old.data[index], index })
    queryClient.setQueryData<ListCache>(queryKey, {
      ...old,
      data: old.data.filter((item) => item.id !== id),
    })
  }
  return removed
}

// puts back only the removed row, not a whole-list snapshot: another delete
// may still be pending and a snapshot would resurrect it
function restoreToLists(queryClient: QueryClient, removed: Removed[]) {
  for (const { queryKey, item, index } of removed) {
    const old = queryClient.getQueryData(queryKey)
    if (!isListCache(old)) continue
    if (old.data.some((row) => row.id === item.id)) continue
    const data = [...old.data]
    data.splice(Math.min(index, data.length), 0, item)
    queryClient.setQueryData<ListCache>(queryKey, { ...old, data })
  }
}

// a refetch (e.g. the invalidation of another delete) returns rows the server
// has not been told to delete yet; hide them again
function reapplyPending(queryClient: QueryClient) {
  for (const entry of pending.values()) {
    removeFromLists(queryClient, entry.listKey, entry.id)
  }
}

type ScheduleOptions = {
  // shown in the undo toast, e.g. "Quadra excluída"
  deletedMessage: string
  // title of the error toast when the server refuses
  failedMessage: string
}

type DeferredDeleteConfig = {
  // namespaces the pending key, so ids of different resources never collide
  kind: string
  // prefix of the cache entries holding `{ data: [...] }` lists with the row
  listKey: QueryKey
  request: (id: Id) => Promise<unknown>
  // refetched after the server accepts; includes what the db cascades to
  invalidate: readonly QueryKey[]
}

// gmail-style delete: the row leaves the screen at once, but the request only
// goes out when the undo window closes. there is no endpoint to recreate a
// court, camera or sponsor, so sending it early would make "Desfazer" undo the
// screen and not the server.
export function useDeferredDelete(config: DeferredDeleteConfig) {
  const queryClient = useQueryClient()
  const owner = useRef(Symbol('deferred-delete')).current

  // leaving the screen inside the window flushes instead of cancelling: the
  // user asked for the delete, so dropping it silently would be worse
  useEffect(() => {
    return () => {
      for (const entry of pending.values()) {
        if (entry.owner === owner && entry.state === 'waiting') {
          clearTimeout(entry.timer)
          void entry.run()
        }
      }
    }
  }, [owner])

  async function schedule(id: Id, options: ScheduleOptions) {
    const { kind, listKey, request, invalidate } = config
    const key = `${kind}:${id}`
    if (pending.has(key)) return

    // an in-flight fetch would overwrite the optimistic removal
    await queryClient.cancelQueries({ queryKey: listKey })
    const removed = removeFromLists(queryClient, listKey, id)

    // no cache had the row: the key does not match what the screen reads, a
    // programming error. going on would hide nothing, make "Desfazer" a no-op
    // and still send the DELETE, so abort before any timer or toast exists.
    if (removed.length === 0) {
      console.error(
        `useDeferredDelete: no cached list under ${JSON.stringify(listKey)} had ${kind} ${id}; delete aborted`,
      )
      toast.error(options.failedMessage)
      return
    }

    const toastId = toast.success(options.deletedMessage, {
      // closed by us (undo, send or flush), never by sonner's own timer:
      // hover pauses that one and "Desfazer" would outlive the window
      ...externalToastLifetime(UNDO_WINDOW_MS),
      action: { label: 'Desfazer', onClick: undo },
    })

    const entry: Entry = {
      listKey,
      id,
      owner,
      state: 'waiting',
      timer: undefined,
      run,
    }
    pending.set(key, entry)
    entry.timer = setTimeout(() => void run(), UNDO_WINDOW_MS)

    function undo() {
      if (entry.state !== 'waiting') return
      clearTimeout(entry.timer)
      pending.delete(key)
      restoreToLists(queryClient, removed)
      toast('Exclusão desfeita', toastLifetime(2000))
    }

    async function run() {
      if (entry.state !== 'waiting') return
      entry.state = 'sending'
      toast.dismiss(toastId)
      try {
        await request(id)
      } catch (error) {
        pending.delete(key)
        // never revert silently: the row comes back and the server's reason
        // (e.g. the 409 for a court with replays) is shown
        restoreToLists(queryClient, removed)
        // the global modal owns 403: a toast on top of it would only repeat it
        if (!isForbiddenError(error)) {
          toast.error(options.failedMessage, {
            description: getApiErrorMessage(error, 'Tente novamente.'),
          })
        }
        return
      }
      // request done: the server is the source of truth again
      pending.delete(key)
      await Promise.all(
        invalidate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      )
      reapplyPending(queryClient)
    }
  }

  return { schedule }
}
