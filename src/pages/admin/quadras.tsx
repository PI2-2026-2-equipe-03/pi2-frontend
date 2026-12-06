import { Pencil, Plus, Trash2, Video, VideoOff } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog'
import { CourtGraphic } from '@/components/court-graphic'
import { EditorialPageHeader } from '@/components/editorial-page-header'
import { EmptyState } from '@/components/empty-state'
import { QueryErrorState } from '@/components/query-error-state'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  indexById,
  useAllMyArenas,
  useCameras,
  useDeleteCamera,
  useDeleteQuadra,
  useMyQuadras,
} from '@/lib/api/queries'
import type { Camera, Quadra } from '@/lib/types'
import { useReturnFocus } from '@/lib/use-return-focus'

import { CameraFormDialog } from './components/camera-form-dialog'
import { buildEntries, courtOverview } from './components/court-inventory-model'
import { CourtsOverviewStrip } from './components/courts-overview-strip'
import { QuadraFormDialog } from './components/quadra-form-dialog'
import {
  CameraStatusBadge,
  QuadraStatusBadge,
} from './components/status-badges'
import { TableSkeleton } from './components/table-skeleton'

type QuadraRow = {
  quadra: Quadra
  arenaNome: string
  camera?: Camera
}

// arenaNome vai junto porque nomes de quadra se repetem entre arenas
// ("Quadra 01" em todas no seed): sem ele o modal não diz qual quadra é.
type DeleteTarget =
  | { kind: 'quadra'; quadra: Quadra; arenaNome: string }
  | { kind: 'camera'; camera: Camera; quadra: Quadra; arenaNome: string }

function quadraLabel(nome: string, arenaNome: string) {
  return arenaNome === '-' ? nome : `${nome} (${arenaNome})`
}

function dialogCopy(target: DeleteTarget | null) {
  if (target?.kind === 'camera') {
    return {
      title: `Excluir a câmera ${target.camera.identificador}?`,
      description: `A ${quadraLabel(target.quadra.nome, target.arenaNome)} deixa de gravar replays até uma nova câmera ser vinculada. Essa ação não pode ser desfeita.`,
    }
  }
  return {
    title: target
      ? `Excluir ${quadraLabel(target.quadra.nome, target.arenaNome)}?`
      : 'Excluir quadra?',
    description:
      'A quadra, a câmera vinculada e todos os replays gravados nela serão apagados. Essa ação não pode ser desfeita.',
  }
}

function DeleteButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
    >
      <Trash2 />
    </Button>
  )
}

function EditButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <Pencil />
    </Button>
  )
}

function CameraCell({
  row,
  onDelete,
  onLinkCamera,
  onEditCamera,
}: {
  row: QuadraRow
  onDelete: (camera: Camera) => void
  onLinkCamera: (quadra: Quadra) => void
  onEditCamera: (camera: Camera, quadra: Quadra) => void
}) {
  const { camera } = row
  const hasCamera = camera != null

  return (
    <div className="flex flex-wrap items-center gap-2">
      {hasCamera ? (
        <>
          <span className="font-mono text-sm">{camera!.identificador}</span>
          <CameraStatusBadge status={camera!.status} />
        </>
      ) : (
        <span className="text-muted-foreground inline-flex items-center gap-1.5 text-sm">
          <VideoOff className="size-4" />
          Sem câmera
        </span>
      )}
      <Button
        variant="outline"
        size="sm"
        onClick={() => onLinkCamera(row.quadra)}
        disabled={hasCamera}
        className="gap-1.5"
        aria-label="Vincular câmera"
        aria-describedby={hasCamera ? 'camera-already-linked' : undefined}
      >
        <Video className="size-3.5" />
        Vincular câmera
        {hasCamera && (
          <span id="camera-already-linked" className="sr-only">
            Câmera já vinculada
          </span>
        )}
      </Button>
      {hasCamera && (
        <>
          <EditButton
            label={`Editar câmera ${camera!.identificador}`}
            onClick={() => onEditCamera(camera!, row.quadra)}
          />
          <DeleteButton
            label={`Excluir câmera ${camera!.identificador}`}
            onClick={() => onDelete(camera!)}
          />
        </>
      )}
    </div>
  )
}

// tela de gestão de quadras e câmeras: CRUD completo (F6-11 / RF-14)
export function AdminQuadras() {
  const quadrasQuery = useMyQuadras()
  const camerasQuery = useCameras()
  // nome da arena é detalhe: falha em /arenas não pode esconder a tabela
  const arenasQuery = useAllMyArenas()
  const deleteQuadra = useDeleteQuadra()
  const deleteCamera = useDeleteCamera()

  // target sobrevive ao `open` para o texto não sumir na animação de fechar
  const [target, setTarget] = useState<DeleteTarget | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [quadraForm, setQuadraForm] = useState<{
    quadra: Quadra | null
    open: boolean
  }>({
    quadra: null,
    open: false,
  })
  const [cameraForm, setCameraForm] = useState<{
    camera: Camera | null
    quadra: Quadra | null
    open: boolean
  }>({ camera: null, quadra: null, open: false })

  const titleRef = useRef<HTMLElement>(null)
  const returnFocus = useReturnFocus(titleRef)

  const rows = useMemo<QuadraRow[]>(() => {
    const arenas = indexById(arenasQuery.data ?? [])
    const cameraByQuadra = new Map(
      (camerasQuery.data ?? []).map((camera) => [camera.quadraId, camera]),
    )
    return (quadrasQuery.data ?? []).map((quadra) => ({
      quadra,
      arenaNome: arenas.get(quadra.arenaId)?.nome ?? '-',
      camera: cameraByQuadra.get(quadra.id),
    }))
  }, [quadrasQuery.data, camerasQuery.data, arenasQuery.data])

  const isLoading = quadrasQuery.isPending || camerasQuery.isPending
  const isError = quadrasQuery.isError || camerasQuery.isError
  // only once the arenas answered: while loading or failed it stays unknown
  const hasNoArena = arenasQuery.isSuccess && arenasQuery.data.length === 0

  function openDeleteDialog(next: DeleteTarget) {
    returnFocus.capture()
    setTarget(next)
    setDialogOpen(true)
  }

  function openQuadraForm(quadra: Quadra | null) {
    setQuadraForm({ quadra, open: true })
  }

  function openCameraForm(camera: Camera | null, quadra: Quadra) {
    setCameraForm({ camera, quadra, open: true })
  }

  function handleRetry() {
    if (quadrasQuery.isError) void quadrasQuery.refetch()
    if (camerasQuery.isError) void camerasQuery.refetch()
  }

  function handleConfirm() {
    if (!target) return
    // a linha sai na hora; falha, desfazer e 403 são tratados pelo hook
    if (target.kind === 'quadra') {
      void deleteQuadra.schedule(target.quadra.id, {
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

  const copy = dialogCopy(target)
  const overview = useMemo(
    () =>
      courtOverview(
        buildEntries(
          quadrasQuery.data ?? [],
          arenasQuery.data ?? [],
          camerasQuery.data ?? [],
        ),
      ),
    [quadrasQuery.data, arenasQuery.data, camerasQuery.data],
  )

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <span ref={titleRef} tabIndex={-1} className="sr-only" />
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

      {isLoading ? (
        <TableSkeleton columns={5} mobileFooter="camera" />
      ) : isError ? (
        <QueryErrorState
          title="Não foi possível carregar as quadras"
          error={quadrasQuery.error ?? camerasQuery.error}
          onRetry={handleRetry}
          isRetrying={quadrasQuery.isFetching || camerasQuery.isFetching}
        />
      ) : rows.length === 0 ? (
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
          <div className="bg-card hidden overflow-hidden rounded-2xl border lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Quadra</TableHead>
                  <TableHead>Arena</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Câmera vinculada</TableHead>
                  <TableHead className="pr-4 text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.quadra.id}>
                    <TableCell className="pl-4 font-medium">
                      {row.quadra.nome}
                    </TableCell>
                    <TableCell>{row.arenaNome}</TableCell>
                    <TableCell>
                      <QuadraStatusBadge disponivel={row.quadra.disponivel} />
                    </TableCell>
                    <TableCell>
                      <CameraCell
                        row={row}
                        onDelete={(camera) =>
                          openDeleteDialog({
                            kind: 'camera',
                            camera,
                            quadra: row.quadra,
                            arenaNome: row.arenaNome,
                          })
                        }
                        onLinkCamera={(quadra) => openCameraForm(null, quadra)}
                        onEditCamera={(camera, quadra) =>
                          openCameraForm(camera, quadra)
                        }
                      />
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <EditButton
                          label={`Editar ${quadraLabel(row.quadra.nome, row.arenaNome)}`}
                          onClick={() => openQuadraForm(row.quadra)}
                        />
                        <DeleteButton
                          label={`Excluir ${quadraLabel(row.quadra.nome, row.arenaNome)}`}
                          onClick={() =>
                            openDeleteDialog({
                              kind: 'quadra',
                              quadra: row.quadra,
                              arenaNome: row.arenaNome,
                            })
                          }
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul role="list" className="flex flex-col gap-3 lg:hidden">
            {rows.map((row) => (
              <li key={row.quadra.id}>
                <Card className="gap-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {row.quadra.nome}
                      </p>
                      <p className="text-muted-foreground truncate text-sm">
                        {row.arenaNome}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <QuadraStatusBadge disponivel={row.quadra.disponivel} />
                      <EditButton
                        label={`Editar ${quadraLabel(row.quadra.nome, row.arenaNome)}`}
                        onClick={() => openQuadraForm(row.quadra)}
                      />
                      <DeleteButton
                        label={`Excluir ${quadraLabel(row.quadra.nome, row.arenaNome)}`}
                        onClick={() =>
                          openDeleteDialog({
                            kind: 'quadra',
                            quadra: row.quadra,
                            arenaNome: row.arenaNome,
                          })
                        }
                      />
                    </div>
                  </div>
                  <CameraCell
                    row={row}
                    onDelete={(camera) =>
                      openDeleteDialog({
                        kind: 'camera',
                        camera,
                        quadra: row.quadra,
                        arenaNome: row.arenaNome,
                      })
                    }
                    onLinkCamera={(quadra) => openCameraForm(null, quadra)}
                    onEditCamera={(camera, quadra) =>
                      openCameraForm(camera, quadra)
                    }
                  />
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      <ConfirmDeleteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={copy.title}
        description={copy.description}
        onConfirm={handleConfirm}
        onCloseAutoFocus={returnFocus.restore}
      />

      <QuadraFormDialog
        quadra={quadraForm.quadra}
        open={quadraForm.open}
        onOpenChange={(open) => setQuadraForm((prev) => ({ ...prev, open }))}
        onCloseAutoFocus={returnFocus.restore}
      />

      <CameraFormDialog
        camera={cameraForm.camera}
        quadra={cameraForm.quadra}
        open={cameraForm.open}
        onOpenChange={(open) => setCameraForm((prev) => ({ ...prev, open }))}
        onCloseAutoFocus={returnFocus.restore}
      />
    </div>
  )
}
