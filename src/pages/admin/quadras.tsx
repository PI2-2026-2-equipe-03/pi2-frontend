import { Plus } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { CourtGraphic } from '@/components/court-graphic'
import { EditorialPageHeader } from '@/components/editorial-page-header'
import { EmptyState } from '@/components/empty-state'
import { QueryErrorState } from '@/components/query-error-state'
import { Button } from '@/components/ui/button'
import { useAllMyArenas, useCameras, useMyQuadras } from '@/lib/api/queries'
import type { Quadra } from '@/lib/types'
import { useReturnFocus } from '@/lib/use-return-focus'

import { CourtFilterBar, CourtViewToggle } from './components/court-filters'
import {
  CourtInventory,
  CourtInventorySkeleton,
  type InventoryView,
} from './components/court-inventory'
import {
  buildEntries,
  type CourtFilters,
  courtOverview,
  EMPTY_FILTERS,
  filterEntries,
  groupByArena,
} from './components/court-inventory-model'
import { CourtsOverviewStrip } from './components/courts-overview-strip'
import { QuadraFormDialog } from './components/quadra-form-dialog'

// court management (F6-11 / RF-14), redesigned in F7-02: an editorial opening,
// the operational strip and the inventory grouped by arena
export function AdminQuadras() {
  const quadrasQuery = useMyQuadras()
  const camerasQuery = useCameras()
  // arena names are detail: a failure in /arenas must not hide the inventory
  const arenasQuery = useAllMyArenas()

  const [filters, setFilters] = useState<CourtFilters>(EMPTY_FILTERS)
  const [view, setView] = useState<InventoryView>('lista')
  const searchRef = useRef<HTMLInputElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [quadraForm, setQuadraForm] = useState<{
    quadra: Quadra | null
    open: boolean
  }>({ quadra: null, open: false })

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
  const overview = useMemo(() => courtOverview(entries), [entries])
  const visible = useMemo(
    () => filterEntries(entries, filters),
    [entries, filters],
  )
  const groups = useMemo(() => groupByArena(visible), [visible])

  const isLoading = quadrasQuery.isPending || camerasQuery.isPending
  const isError = quadrasQuery.isError || camerasQuery.isError
  // only once the arenas answered: while loading or failed it stays unknown
  const hasNoArena = arenasQuery.isSuccess && arenasQuery.data.length === 0

  function openQuadraForm(quadra: Quadra | null) {
    returnFocus.capture()
    setQuadraForm({ quadra, open: true })
  }

  function handleRetry() {
    if (quadrasQuery.isError) void quadrasQuery.refetch()
    if (camerasQuery.isError) void camerasQuery.refetch()
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <EditorialPageHeader
        kicker="Infraestrutura · Quadras"
        sectionNumber={2}
        title="O jogo acontece aqui."
        description="Arenas, quadras e câmeras cadastradas em um só lugar: veja o que está indisponível ou em manutenção sem ler linha por linha."
        primaryAction={
          <Button variant="brand" onClick={() => openQuadraForm(null)}>
            <Plus className="size-4" />
            Nova quadra
          </Button>
        }
        secondaryAction={
          <Button variant="outline" asChild>
            <a href="#inventario">Explorar inventário</a>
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
        className="flex scroll-mt-20 flex-col gap-6 outline-none"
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
          </>
        )}
      </section>

      <QuadraFormDialog
        quadra={quadraForm.quadra}
        open={quadraForm.open}
        onOpenChange={(open) => setQuadraForm((prev) => ({ ...prev, open }))}
        onCloseAutoFocus={returnFocus.restore}
      />
    </div>
  )
}
