import {
  type QueryClient,
  type QueryKey,
  useQueryClient,
} from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { toast } from 'sonner'

import { getApiErrorMessage, isForbiddenError } from '@/lib/errors'
import type { Id } from '@/lib/types'

// how long "Desfazer" stays available before the DELETE is really sent
export const UNDO_WINDOW_MS = 5000

type ListCache = { data: { id: Id }[] }

type Removed = { item: { id: Id }; index: number }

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

function removeFromList(
  queryClient: QueryClient,
  listKey: QueryKey,
  id: Id,
): Removed | undefined {
  let removed: Removed | undefined
  queryClient.setQueryData<ListCache>(listKey, (old) => {
    if (!old) return old
    const index = old.data.findIndex((item) => item.id === id)
    if (index === -1) return old
    removed = { item: old.data[index], index }
    return { ...old, data: old.data.filter((item) => item.id !== id) }
  })
  return removed
}

// puts back only the removed row, not a whole-list snapshot: another delete
// may still be pending and a snapshot would resurrect it
function restoreToList(
  queryClient: QueryClient,
  listKey: QueryKey,
  removed: Removed,
) {
  queryClient.setQueryData<ListCache>(listKey, (old) => {
    if (!old) return old
    if (old.data.some((item) => item.id === removed.item.id)) return old
    const data = [...old.data]
    data.splice(Math.min(removed.index, data.length), 0, removed.item)
    return { ...old, data }
  })
}

// a refetch (e.g. the invalidation of another delete) returns rows the server
// has not been told to delete yet; hide them again
function reapplyPending(queryClient: QueryClient) {
  for (const entry of pending.values()) {
    removeFromList(queryClient, entry.listKey, entry.id)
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
  // cache entry that holds the `{ data: [...] }` list the row is removed from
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
    const removed = removeFromList(queryClient, listKey, id)

    const toastId = toast(options.deletedMessage, {
      // closed by us (undo, send or flush), never by sonner's own timer:
      // hover pauses that one and "Desfazer" would outlive the window
      duration: Infinity,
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
      if (removed) restoreToList(queryClient, listKey, removed)
      toast('Exclusão desfeita', { duration: 2000 })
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
        if (removed) restoreToList(queryClient, listKey, removed)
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
