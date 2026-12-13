import { Plus } from 'lucide-react'
import { useQueryState } from 'nuqs'
import { useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { toast } from 'sonner'

import { CourtGraphic } from '@/components/court-graphic'
import { EditorialPageHeader } from '@/components/editorial-page-header'
import { EmptyState } from '@/components/empty-state'
import {
  ADMIN_NAV_ITEMS,
  sectionNumberFor,
} from '@/components/navigation/nav-items'
import { PaginationControl } from '@/components/pagination-control'
import { QueryErrorState } from '@/components/query-error-state'
import { Button } from '@/components/ui/button'
import {
  useAllMyArenas,
  useArenaAgentTokens,
  useCurrentUser,
  useMyArenas,
} from '@/lib/api/queries'
import { canCreateArena, canManageAgentTokens } from '@/lib/arena-agent'
import { usePagination, useRequestedPage } from '@/lib/pagination'
import type { Arena, ArenaAgent, ArenaAgentStatus } from '@/lib/types'
import { useDebouncedValue } from '@/lib/use-debounced-value'
import { useReturnFocus } from '@/lib/use-return-focus'

import {
  IssueAgentTokenDialog,
  RevokeAgentTokenDialog,
} from './components/agent-token-dialogs'
import type { AgentInfo, DialogKind } from './components/arena-agent-status'
import { ArenaFilterBar } from './components/arena-filters'
import { ArenaFormDialog } from './components/arena-form-dialog'
import {
  ArenaInventory,
  ArenaInventorySkeleton,
  type InventoryView,
} from './components/arena-inventory'
import { ArenasOverviewStrip } from './components/arenas-overview-strip'
import { DeleteArenaDialog } from './components/delete-arena-dialog'

const PAGE_SIZE = 10

// arenas of the gestão area: list, register, edit, delete and, for the ADM, the
// recording agent token. the token value is never listed: it only appears in
// the modal right after it is generated
export function AdminArenas() {
  const { data: currentUser } = useCurrentUser()
  const role = currentUser?.role
  const location = useLocation()
  const sectionNumber = sectionNumberFor(
    location.pathname,
    ADMIN_NAV_ITEMS,
    currentUser?.role,
  )
  const manageTokens = canManageAgentTokens(role)
  const mayCreate = canCreateArena(role)

  const [q, setQ] = useQueryState('q', { defaultValue: '' })
  const search = useDebouncedValue(q.trim())
  const [cidade, setCidade] = useQueryState('cidade', { defaultValue: '' })
  const [view, setView] = useState<InventoryView>('lista')
  const requestedPage = useRequestedPage('page')
  const params = {
    page: requestedPage,
    limit: PAGE_SIZE,
    q: search || undefined,
    cidade: cidade || undefined,
  }
  // the list comes from GET /arenas/mine (scoped: a CLI only sees its own
  // arenas), which has the address and the photo. the
  // agent status route has neither, so for the ADM it is fetched with the same
  // filters and page (same ORDER BY nome, id) and joined by arena id
  const query = useMyArenas(params)
  const agentsQuery = useArenaAgentTokens(params, manageTokens)
  // unfiltered list: feeds the panorama, which must not move with the search
  const allArenasQuery = useAllMyArenas()

  const agentById = useMemo(
    () =>
      new Map(
        (agentsQuery.data?.items ?? []).map((item) => [item.id, item.agent]),
      ),
    [agentsQuery.data],
  )

  function agentInfoOf(arena: Arena): AgentInfo {
    if (agentById.has(arena.id)) {
      return { state: 'ready', agent: agentById.get(arena.id) ?? null }
    }
    // a placeholder page (the previous one, while the next loads) is not an answer
    return agentsQuery.isError ||
      (agentsQuery.isSuccess && !agentsQuery.isPlaceholderData)
      ? { state: 'unavailable' }
      : { state: 'loading' }
  }

  function agentOf(arena: Arena): ArenaAgent | null | undefined {
    const info = agentInfoOf(arena)
    return info.state === 'ready' ? info.agent : undefined
  }

  const pagination = usePagination({
    items: query.data?.items ?? [],
    pageSize: PAGE_SIZE,
    pageParam: 'page',
    totalPages: query.data?.pagination.totalPages ?? null,
  })

  // every dialog keeps its target past `open` so the copy survives the close
  // animation. a null form target means "register"
  const [tokenTarget, setTokenTarget] = useState<ArenaAgentStatus | null>(null)
  const [tokenDialog, setTokenDialog] = useState<DialogKind | null>(null)
  const [formTarget, setFormTarget] = useState<Arena | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Arena | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const inventoryRef = useRef<HTMLElement>(null)
  const returnFocus = useReturnFocus(inventoryRef)

  function handleToken(arena: Arena, kind: DialogKind) {
    const agent = agentOf(arena)
    if (agent === undefined) return
    returnFocus.capture()
    setTokenTarget({
      id: arena.id,
      codigo: arena.codigo,
      nome: arena.nome,
      cidade: arena.cidade,
      agent,
    })
    setTokenDialog(kind)
  }

  function handleEdit(arena: Arena | null) {
    returnFocus.capture()
    setFormTarget(arena)
    setFormOpen(true)
  }

  function handleDelete(arena: Arena) {
    returnFocus.capture()
    setDeleteTarget(arena)
    setDeleteOpen(true)
  }

  const rows = pagination.pageItems
  const allArenas = allArenasQuery.data ?? []
  const agentItems = agentsQuery.data?.items
  const cities = [...new Set(allArenas.map((arena) => arena.cidade))].sort(
    (a, b) => a.localeCompare(b, 'pt-BR'),
  )
  const cityCounts = allArenas.reduce(
    (acc, arena) => {
      acc[arena.cidade] = (acc[arena.cidade] ?? 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )
  // with no arena at all there is nothing to search or filter yet
  const filtered = Boolean(search || cidade)
  const showFilters =
    !query.isError &&
    (query.isPending || rows.length > 0 || filtered || q !== '')
  const overview = {
    arenas: allArenas.length,
    cities: new Set(allArenas.map((arena) => arena.cidade)).size,
    withToken:
      manageTokens && agentItems
        ? agentItems.filter((item) => item.agent).length
        : null,
    withoutToken:
      manageTokens && agentItems
        ? agentItems.filter((item) => !item.agent).length
        : null,
  }
  const showAgentColumn = manageTokens

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <EditorialPageHeader
        kicker="Infraestrutura · Arenas"
        sectionNumber={sectionNumber}
        title="Arenas e agentes"
        description="Cadastre e edite as arenas e gerencie o token do agente de gravação: cada arena se identifica pelo código e o agente, pelo token."
        primaryAction={
          mayCreate ? (
            <Button variant="brand" onClick={() => handleEdit(null)}>
              <Plus className="size-4" />
              Cadastrar arena
            </Button>
          ) : undefined
        }
        graphic={
          <div className="max-w-56 sm:max-w-72 lg:max-w-none">
            <CourtGraphic />
          </div>
        }
      />

      <ArenasOverviewStrip
        overview={overview}
        loading={allArenasQuery.isPending}
      />

      {manageTokens && agentsQuery.isError ? (
        <div
          role="alert"
          className="border-destructive/40 bg-destructive/10 flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 text-sm"
        >
          <span>
            Não foi possível carregar o status dos agentes. Os botões de token
            voltam quando ele carregar.
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void agentsQuery.refetch()}
            disabled={agentsQuery.isFetching}
          >
            Tentar de novo
          </Button>
        </div>
      ) : null}

      <section
        ref={inventoryRef}
        tabIndex={-1}
        aria-labelledby="inventario-titulo"
        className="flex scroll-mt-20 flex-col gap-6 outline-none"
      >
        <h2 id="inventario-titulo" className="sr-only">
          Inventário de arenas
        </h2>
        {showFilters ? (
          <ArenaFilterBar
            query={q}
            onQueryChange={(value) => {
              void setQ(value || null)
              pagination.setPage(1)
            }}
            city={cidade}
            cities={cities}
            cityCounts={cityCounts}
            onCityChange={(value) => {
              void setCidade(value || null)
              pagination.setPage(1)
            }}
            total={query.data?.pagination.total ?? 0}
            view={view}
            onViewChange={setView}
            onClear={() => {
              void setQ(null)
              void setCidade(null)
              pagination.setPage(1)
            }}
          />
        ) : null}
        {query.isPending ? (
          <ArenaInventorySkeleton />
        ) : query.isError ? (
          <QueryErrorState
            title="Não foi possível carregar as arenas"
            error={query.error}
            onRetry={() => void query.refetch()}
            isRetrying={query.isFetching}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            ilustracao={filtered ? 'busca-vazia' : 'sem-arenas'}
            title={
              filtered ? 'Nenhuma arena encontrada' : 'Nenhuma arena cadastrada'
            }
            description={
              filtered
                ? 'Confira o nome digitado e a cidade escolhida, ou limpe a busca e o filtro.'
                : 'As arenas aparecem aqui assim que forem cadastradas.'
            }
            action={
              mayCreate && !filtered ? (
                <Button type="button" onClick={() => handleEdit(null)}>
                  <Plus />
                  Cadastrar arena
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <ArenaInventory
              view={view}
              entries={rows.map((arena) => ({
                arena,
                agentInfo: agentInfoOf(arena),
              }))}
              showAgent={showAgentColumn}
              manageTokens={manageTokens}
              offset={(pagination.page - 1) * PAGE_SIZE}
              onToken={handleToken}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
            <PaginationControl
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={pagination.setPage}
            />
          </>
        )}
      </section>

      <ArenaFormDialog
        arena={formTarget}
        open={formOpen}
        onOpenChange={setFormOpen}
        onCloseAutoFocus={returnFocus.restore}
      />
      <DeleteArenaDialog
        arena={deleteTarget}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={(arena) => toast.success(`${arena.nome} foi excluída`)}
        onCloseAutoFocus={returnFocus.restore}
      />
      <IssueAgentTokenDialog
        arena={tokenTarget}
        open={tokenDialog === 'issue'}
        onOpenChange={(open) => {
          if (!open) setTokenDialog(null)
        }}
        onCloseAutoFocus={returnFocus.restore}
      />
      <RevokeAgentTokenDialog
        arena={tokenTarget}
        open={tokenDialog === 'revoke'}
        onOpenChange={(open) => {
          if (!open) setTokenDialog(null)
        }}
        onCloseAutoFocus={returnFocus.restore}
      />
    </div>
  )
}
