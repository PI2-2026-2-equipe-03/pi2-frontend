import { Plus } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog'
import { CourtGraphic } from '@/components/court-graphic'
import { EditorialPageHeader } from '@/components/editorial-page-header'
import { EmptyState } from '@/components/empty-state'
import {
  ADMIN_NAV_ITEMS,
  sectionNumberFor,
} from '@/components/navigation/nav-items'
import { QueryErrorState } from '@/components/query-error-state'
import { Button } from '@/components/ui/button'
import {
  useAllMyArenas,
  useCameras,
  useCurrentUser,
  useDeleteCamera,
  useDeleteQuadra,
  useMyQuadras,
} from '@/lib/api/queries'
import type { Camera, Quadra } from '@/lib/types'
import { useReturnFocus } from '@/lib/use-return-focus'

import { CameraFormDialog } from './components/camera-form-dialog'
import { CourtFilterBar, CourtViewToggle } from './components/court-filters'
import {
  CourtInspector,
  InspectorPlaceholder,
} from './components/court-inspector'
import {
  CourtInventory,
  CourtInventorySkeleton,
  type InventoryView,
} from './components/court-inventory'
import {
  buildEntries,
  type CourtEntry,
  type CourtFilters,
  courtOverview,
  EMPTY_FILTERS,
  filterEntries,
  groupByArena,
  quadraLabel,
} from './components/court-inventory-model'
import { CourtsOverviewStrip } from './components/courts-overview-strip'
import { QuadraFormDialog } from './components/quadra-form-dialog'

// the court is named with its arena: the seed repeats "Quadra 01" in every
// arena, so a confirmation without the arena does not say which one goes
type DeleteTarget =
  | { kind: 'quadra'; entry: CourtEntry }
  | { kind: 'camera'; entry: CourtEntry; camera: Camera }

function dialogCopy(target: DeleteTarget | null) {
  if (target?.kind === 'camera') {
    return {
      title: `Excluir a câmera ${target.camera.identificador}?`,
      description: `A ${quadraLabel(target.entry)} deixa de gravar replays por esta câmera. Essa ação não pode ser desfeita.`,
    }
  }
  return {
    title: target ? `Excluir ${quadraLabel(target.entry)}?` : 'Excluir quadra?',
    // the database cascade takes all of this with the court
    description:
      'Serão apagados junto: as câmeras vinculadas, os vínculos com patrocinadores e todos os replays gravados nesta quadra. Essa ação não pode ser desfeita.',
  }
}

function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

// court management (F6-11 / RF-14), redesigned in F7-02: an editorial opening,
// the operational strip and the inventory grouped by arena
export function AdminQuadras() {
  const quadrasQuery = useMyQuadras()
  const camerasQuery = useCameras()
  // arena names are detail: a failure in /arenas must not hide the inventory
  const arenasQuery = useAllMyArenas()
  const { data: currentUser } = useCurrentUser()
  const location = useLocation()
  const sectionNumber = sectionNumberFor(
    location.pathname,
    ADMIN_NAV_ITEMS,
    currentUser?.role,
  )

  const [filters, setFilters] = useState<CourtFilters>(EMPTY_FILTERS)
  const [view, setView] = useState<InventoryView>('lista')
  const searchRef = useRef<HTMLInputElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [quadraForm, setQuadraForm] = useState<{
    quadra: Quadra | null
    open: boolean
  }>({ quadra: null, open: false })
  const [cameraForm, setCameraForm] = useState<{
    camera: Camera | null
    entry: CourtEntry | null
    open: boolean
  }>({ camera: null, entry: null, open: false })
  // the target outlives `open` so the text does not vanish while it closes
  const [target, setTarget] = useState<DeleteTarget | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const deleteQuadra = useDeleteQuadra()
  const deleteCamera = useDeleteCamera()

  const inventoryRef = useRef<HTMLElement>(null)
  const returnFocus = useReturnFocus(inventoryRef)

  const entries = useMemo(
    () =>
      buildEntries(
        quadrasQuery.data ?? [],
        arenasQuery.data ?? [],
        camerasQuery.data ?? [],
      ),
    [quadrasQuery.data, arenasQuery.data, camerasQuery.data],
  )
  const selectedEntry = useMemo(
    () => entries.find((entry) => entry.quadra.id === selectedId) ?? null,
    [entries, selectedId],
  )
  const overview = useMemo(() => courtOverview(entries), [entries])
  const visible = useMemo(
    () => filterEntries(entries, filters),
    [entries, filters],
  )
  const groups = useMemo(() => groupByArena(visible), [visible])

  const copy = dialogCopy(target)
  const isLoading = quadrasQuery.isPending || camerasQuery.isPending
  const isError = quadrasQuery.isError || camerasQuery.isError
  // only once the arenas answered: while loading or failed it stays unknown
  const hasNoArena = arenasQuery.isSuccess && arenasQuery.data.length === 0

  function openQuadraForm(quadra: Quadra | null) {
    returnFocus.capture()
    setQuadraForm({ quadra, open: true })
  }

  function openCameraForm(entry: CourtEntry, camera: Camera | null) {
    returnFocus.capture()
    setCameraForm({ camera, entry, open: true })
  }

  function openDeleteDialog(next: DeleteTarget) {
    returnFocus.capture()
    setTarget(next)
    setDialogOpen(true)
  }

  function handleConfirmDelete() {
    if (!target) return
    // the row leaves at once; failure, undo and 403 are handled by the hook
    if (target.kind === 'quadra') {
      setSelectedId(null)
      void deleteQuadra.schedule(target.entry.quadra.id, {
        deletedMessage: 'Quadra excluída',
        failedMessage: 'Não foi possível excluir a quadra',
      })
    } else {
      void deleteCamera.schedule(target.camera.id, {
        deletedMessage: 'Câmera excluída',
        failedMessage: 'Não foi possível excluir a câmera',
      })
    }
    setDialogOpen(false)
  }

  function focusSearch() {
    const input = searchRef.current
    if (!input) return false
    input.focus()
    input.select()
    return true
  }

  // `/` and Ctrl/Cmd+K focus the search. `/` stays a character while typing in
  // any field, and neither fires behind an open dialog or drawer.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey) return
      const modalOpen = document.querySelector(
        '[role="dialog"], [role="alertdialog"]',
      )
      if (modalOpen) return
      const isK = event.key.toLowerCase() === 'k'
      if (isK && (event.ctrlKey || event.metaKey)) {
        if (focusSearch()) event.preventDefault()
        return
      }
      if (
        event.key === '/' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !isTypingTarget(event.target)
      ) {
        if (focusSearch()) event.preventDefault()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  function handleRetry() {
    if (quadrasQuery.isError) void quadrasQuery.refetch()
    if (camerasQuery.isError) void camerasQuery.refetch()
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <EditorialPageHeader
        kicker="Infraestrutura · Quadras"
        sectionNumber={sectionNumber}
        title="O jogo acontece aqui."
        description="Arenas, quadras e câmeras cadastradas em um só lugar: veja o que está indisponível ou em manutenção sem ler linha por linha."
        primaryAction={
          <Button variant="brand" onClick={() => openQuadraForm(null)}>
            <Plus className="size-4" />
            Nova quadra
          </Button>
        }
        secondaryAction={
          <Button
            variant="outline"
            onClick={() => {
              if (!focusSearch()) inventoryRef.current?.focus()
            }}
          >
            Explorar inventário
          </Button>
        }
        graphic={
          <div className="max-w-56 sm:max-w-72 lg:max-w-none">
            <CourtGraphic />
          </div>
        }
      />

      <CourtsOverviewStrip overview={overview} loading={isLoading} />

      <section
        id="inventario"
        ref={inventoryRef}
        tabIndex={-1}
        aria-labelledby="inventario-titulo"
        className={
          entries.length > 0 && !isLoading && !isError
            ? 'grid scroll-mt-20 gap-8 outline-none lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start'
            : 'flex scroll-mt-20 flex-col gap-6 outline-none'
        }
      >
        <h2 id="inventario-titulo" className="sr-only">
          Inventário de quadras
        </h2>

        {isLoading ? (
          <CourtInventorySkeleton />
        ) : isError ? (
          <QueryErrorState
            title="Não foi possível carregar as quadras"
            error={quadrasQuery.error ?? camerasQuery.error}
            onRetry={handleRetry}
            isRetrying={quadrasQuery.isFetching || camerasQuery.isFetching}
          />
        ) : entries.length === 0 ? (
          // two different empties: no arena means a court cannot be created at
          // all, so the way out is the arena screen, not this form
          hasNoArena ? (
            <EmptyState
              ilustracao="sem-quadras"
              title="Você ainda não tem uma arena"
              description="Cadastre sua arena primeiro: as quadras e as câmeras ficam dentro dela."
              action={
                <Button asChild>
                  <Link to="/admin/arenas">
                    <Plus className="size-4" />
                    Cadastrar arena
                  </Link>
                </Button>
              }
            />
          ) : (
            <EmptyState
              ilustracao="sem-quadras"
              title="Você ainda não tem quadras"
              description="Cadastre a primeira quadra da sua arena para começar."
              action={
                <Button onClick={() => openQuadraForm(null)}>
                  <Plus className="size-4" />
                  Cadastrar quadra
                </Button>
              }
            />
          )
        ) : (
          <>
            <div className="flex min-w-0 flex-col gap-6">
              <CourtFilterBar
                filters={filters}
                onChange={setFilters}
                shown={visible.length}
                total={entries.length}
                arenas={groups.length}
                searchRef={searchRef}
                viewToggle={<CourtViewToggle value={view} onChange={setView} />}
              />
              {visible.length === 0 ? (
                <EmptyState
                  ilustracao="busca-vazia"
                  title="Nenhuma quadra encontrada"
                  description="Nada no inventário carregado combina com a busca e os filtros. A busca olha o nome da quadra, o nome da arena e o identificador da câmera."
                  action={
                    <Button
                      variant="brandOutline"
                      onClick={() => setFilters(EMPTY_FILTERS)}
                    >
                      Limpar busca e filtros
                    </Button>
                  }
                />
              ) : (
                <CourtInventory
                  view={view}
                  groups={groups}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                />
              )}
            </div>
            {selectedEntry ? null : <InspectorPlaceholder />}
            <CourtInspector
              entry={selectedEntry}
              onClose={() => setSelectedId(null)}
              onEditCourt={(entry) => openQuadraForm(entry.quadra)}
              onDeleteCourt={(entry) =>
                openDeleteDialog({ kind: 'quadra', entry })
              }
              onLinkCamera={(entry) => openCameraForm(entry, null)}
              onEditCamera={(entry, camera) => openCameraForm(entry, camera)}
              onDeleteCamera={(entry, camera) =>
                openDeleteDialog({ kind: 'camera', entry, camera })
              }
            />
          </>
        )}
      </section>

      <ConfirmDeleteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={copy.title}
        description={copy.description}
        onConfirm={handleConfirmDelete}
        onCloseAutoFocus={returnFocus.restore}
      />

      <CameraFormDialog
        camera={cameraForm.camera}
        quadra={cameraForm.entry?.quadra ?? null}
        arenaNome={cameraForm.entry?.arena?.nome}
        open={cameraForm.open}
        onOpenChange={(open) => setCameraForm((prev) => ({ ...prev, open }))}
        onCloseAutoFocus={returnFocus.restore}
      />

      <QuadraFormDialog
        quadra={quadraForm.quadra}
        open={quadraForm.open}
        onOpenChange={(open) => setQuadraForm((prev) => ({ ...prev, open }))}
        onCloseAutoFocus={returnFocus.restore}
      />
    </div>
  )
}
