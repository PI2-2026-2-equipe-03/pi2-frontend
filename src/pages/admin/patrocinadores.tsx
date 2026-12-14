import { Plus, Search, X } from 'lucide-react'
import { useQueryState } from 'nuqs'
import { useId, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog'
import { EditorialPageHeader } from '@/components/editorial-page-header'
import { EmptyState } from '@/components/empty-state'
import {
  ADMIN_NAV_ITEMS,
  sectionNumberFor,
} from '@/components/navigation/nav-items'
import { QueryErrorState } from '@/components/query-error-state'
import { TechnicalLabel } from '@/components/technical-label'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  indexById,
  useCurrentUser,
  useDeletePatrocinador,
  usePatrocinadores,
  useQuadras,
} from '@/lib/api/queries'
import type { PatrocinadorView } from '@/lib/types'
import { useReturnFocus } from '@/lib/use-return-focus'

import { PatrocinadorFormDialog } from './components/patrocinador-form-dialog'
import {
  SponsorInventory,
  SponsorInventorySkeleton,
} from './components/sponsor-inventory'
import {
  filterSponsors,
  linkedCourts,
  sponsorOverview,
} from './components/sponsor-inventory-model'
import { SponsorsOverviewStrip } from './components/sponsors-overview-strip'

function deleteDescription(
  sponsor: PatrocinadorView | null,
  courtNames: string[],
): string {
  if (!sponsor) return ''
  const count = sponsor.quadraIds.length
  const where =
    courtNames.length > 0
      ? `${count === 1 ? 'a quadra' : `as ${count} quadras`} ${courtNames.join(', ')}`
      : `${count} ${count === 1 ? 'quadra' : 'quadras'}`
  return `Excluir o patrocinador também remove o vínculo com ${where}: ele deixa de aparecer nos novos replays. Essa ação não pode ser desfeita.`
}

// sponsors of the gestão area: an inventory of media, read as "what exists and
// where it is linked". GET /sponsors is scoped by the server (a CLI sees only
// its own) and has no search, so the search below runs on the loaded list
export function AdminPatrocinadores() {
  const { data: currentUser } = useCurrentUser()
  const role = currentUser?.role
  const location = useLocation()
  const sectionNumber = sectionNumberFor(
    location.pathname,
    ADMIN_NAV_ITEMS,
    currentUser?.role,
  )

  const patrocinadoresQuery = usePatrocinadores()
  // only labels: a failure on /courts must not hide the sponsors
  const quadrasQuery = useQuadras()
  const deletePatrocinador = useDeletePatrocinador()

  const [q, setQ] = useQueryState('q', { defaultValue: '' })
  const searchId = useId()

  // target outlives `open` so the copy survives the close animation
  const [target, setTarget] = useState<PatrocinadorView | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const inventoryRef = useRef<HTMLElement>(null)
  const returnFocus = useReturnFocus(inventoryRef)

  const [formTarget, setFormTarget] = useState<PatrocinadorView | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  function handleEdit(patrocinador: PatrocinadorView | null) {
    returnFocus.capture()
    setFormTarget(patrocinador)
    setFormOpen(true)
  }

  const quadras = useMemo(
    () => indexById(quadrasQuery.data ?? []),
    [quadrasQuery.data],
  )
  const patrocinadores = useMemo(
    () => patrocinadoresQuery.data ?? [],
    [patrocinadoresQuery.data],
  )
  const visible = useMemo(
    () => filterSponsors(patrocinadores, quadras, q),
    [patrocinadores, quadras, q],
  )
  const overview = patrocinadoresQuery.isSuccess
    ? sponsorOverview(patrocinadores, quadrasQuery.data)
    : null
  const searching = q.trim() !== ''

  function openDialog(patrocinador: PatrocinadorView) {
    returnFocus.capture()
    setTarget(patrocinador)
    setDialogOpen(true)
  }

  function handleConfirm() {
    if (!target) return
    // the row leaves at once; failure, undo and 403 are handled by the hook
    void deletePatrocinador.schedule(target.id, {
      deletedMessage: 'Patrocinador excluído',
      failedMessage: 'Não foi possível excluir o patrocinador',
    })
    setDialogOpen(false)
  }

  const showSearch =
    !patrocinadoresQuery.isError &&
    (patrocinadoresQuery.isPending || patrocinadores.length > 0)

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <EditorialPageHeader
        kicker="Mídia · Patrocinadores"
        sectionNumber={sectionNumber}
        title="Patrocinadores"
        description="Cada marca aparece como selo nos replays das quadras em que está vinculada. Aqui você vê o que existe e onde está."
        primaryAction={
          role === 'CLI' || role === 'ADM' ? (
            <Button variant="brand" onClick={() => handleEdit(null)}>
              <Plus className="size-4" />
              Cadastrar patrocinador
            </Button>
          ) : undefined
        }
      />

      <SponsorsOverviewStrip
        overview={overview}
        loading={patrocinadoresQuery.isPending}
      />

      <section
        ref={inventoryRef}
        tabIndex={-1}
        aria-labelledby="inventario-patrocinadores"
        className="flex scroll-mt-20 flex-col gap-6 outline-none"
      >
        <h2 id="inventario-patrocinadores" className="sr-only">
          Inventário de patrocinadores
        </h2>

        {showSearch ? (
          <div role="search" className="flex flex-col gap-2">
            <div className="relative">
              <label htmlFor={searchId} className="sr-only">
                Buscar patrocinador ou quadra
              </label>
              <Search
                aria-hidden="true"
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              />
              <Input
                id={searchId}
                type="search"
                autoComplete="off"
                placeholder="Buscar patrocinador ou quadra"
                value={q}
                onChange={(event) => void setQ(event.target.value || null)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && q) {
                    event.preventDefault()
                    void setQ(null)
                  }
                }}
                className="pr-12 pl-9 [&::-webkit-search-cancel-button]:hidden"
              />
              {q ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Limpar busca"
                  onClick={() => void setQ(null)}
                  className="absolute top-1/2 right-1 -translate-y-1/2"
                >
                  <X />
                </Button>
              ) : null}
            </div>
            {!patrocinadoresQuery.isPending ? (
              <TechnicalLabel aria-live="polite">
                {searching
                  ? `${visible.length} de ${patrocinadores.length} patrocinadores`
                  : `${patrocinadores.length} ${patrocinadores.length === 1 ? 'patrocinador' : 'patrocinadores'}`}
              </TechnicalLabel>
            ) : null}
          </div>
        ) : null}

        {patrocinadoresQuery.isPending ? (
          <SponsorInventorySkeleton />
        ) : patrocinadoresQuery.isError ? (
          <QueryErrorState
            title="Não foi possível carregar os patrocinadores"
            error={patrocinadoresQuery.error}
            onRetry={() => void patrocinadoresQuery.refetch()}
            isRetrying={patrocinadoresQuery.isFetching}
          />
        ) : patrocinadores.length === 0 ? (
          <EmptyState
            ilustracao="sem-patrocinadores"
            title="Nenhum patrocinador cadastrado"
            description="Os patrocinadores vinculados às suas quadras aparecem aqui."
          />
        ) : visible.length === 0 ? (
          <EmptyState
            ilustracao="busca-vazia"
            title="Nenhum patrocinador encontrado"
            description="Confira o nome digitado ou limpe a busca."
            action={
              <Button
                type="button"
                variant="outline"
                onClick={() => void setQ(null)}
              >
                Limpar busca
              </Button>
            }
          />
        ) : (
          <SponsorInventory
            sponsors={visible}
            courts={quadras}
            onDelete={openDialog}
          />
        )}
      </section>

      <ConfirmDeleteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={`Excluir ${target?.nome ?? 'patrocinador'}?`}
        description={deleteDescription(
          target,
          target
            ? linkedCourts(target.quadraIds, quadras).known.map(
                (court) => court.nome,
              )
            : [],
        )}
        onConfirm={handleConfirm}
        onCloseAutoFocus={returnFocus.restore}
      />
      <PatrocinadorFormDialog
        patrocinador={formTarget}
        open={formOpen}
        onOpenChange={setFormOpen}
        onCloseAutoFocus={returnFocus.restore}
      />
    </div>
  )
}
