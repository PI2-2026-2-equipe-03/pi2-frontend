import Axios from 'axios'
import {
  ArrowLeft,
  Calendar,
  Download,
  MapPin,
  Share2,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { DeleteReplayDialog } from '@/components/delete-replay-dialog'
import { EmptyState } from '@/components/empty-state'
import { QueryErrorState } from '@/components/query-error-state'
import { ReplayExpiry } from '@/components/replay-expiry'
import { ReplayPlayer } from '@/components/replay-player'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { resolveMediaUrl } from '@/lib/api/mappers'
import { useCurrentUser, useDeleteReplay, useReplay } from '@/lib/api/queries'
import type { DeleteReplayBody } from '@/lib/api/replays'
import { formatDuration } from '@/lib/dates'
import { shareReplay } from '@/lib/share-replay'
import type { UserRole } from '@/lib/types'
import { useReplayDownload } from '@/lib/use-replay-download'

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
})

// roles that can delete replays: CLI (manager) and ADM (administrator)
const DELETE_ROLES: readonly UserRole[] = ['CLI', 'ADM']

// a tela cabe no slot que o AppLayout deixa: o header (4rem + área segura) + o padding do main
// (p-4 no mobile, p-8 no md+). sem isso o conteúdo gera scroll de página.
// abaixo de 36rem de altura (celular deitado) travar a altura espremeria o
// player a ponto de esconder o botão de download: ali o scroll normal é melhor.
// the bottom bar (below lg) is discounted through a local var holding the same
// value as bottomNavInset: without it the download button sat half under the
// bar on first paint
const SHELL =
  'mx-auto flex h-[calc(100svh-var(--tg-header-height)-2rem-var(--tg-bottom-nav-height))] w-full max-w-6xl flex-col gap-3 [--tg-bottom-nav-height:calc(3.5rem+1px+var(--tg-safe-area-bottom))] md:h-[calc(100svh-var(--tg-header-height)-4rem-var(--tg-bottom-nav-height))] md:gap-4 lg:[--tg-bottom-nav-height:0px] [@media(max-height:36rem)]:h-auto'

// below lg the player keeps 16:9 and the details sit right under it; from lg the
// card fills the slot and the player takes the left column
const CARD =
  'shadow-card grid min-h-0 grid-rows-[auto_auto] overflow-hidden rounded-2xl py-0 max-lg:flex-none lg:flex-1 lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-1'

// default aspect ratio for vertical video (9:16) before metadata loads
const DEFAULT_ASPECT = 'aspect-[9/16]'

interface ReplayPlayerViewProps {
  view: {
    arquivoUrl: string
    thumbnailUrl: string
    court: { nome: string }
    expiresAt: string | null
    duration: number | null
  }
  resolveMediaUrl: (url: string) => string
  formatDuration: (seconds: number | null | undefined) => string
}

function ReplayPlayerView({
  view,
  resolveMediaUrl,
  formatDuration,
}: ReplayPlayerViewProps) {
  const [videoMeta, setVideoMeta] = useState<{
    width: number
    height: number
    duration: number
  } | null>(null)

  const aspectRatio = videoMeta
    ? `aspect-[${videoMeta.width}/${videoMeta.height}]`
    : DEFAULT_ASPECT

  const displayDuration = videoMeta?.duration ?? view.duration

  return (
    <div
      className={`relative ${aspectRatio} min-h-0 overflow-hidden bg-black lg:aspect-auto`}
    >
      <ReplayPlayer
        src={resolveMediaUrl(view.arquivoUrl)}
        poster={resolveMediaUrl(view.thumbnailUrl)}
        label={`Replay de ${view.court.nome}`}
        className="size-full object-contain"
        onMetadata={setVideoMeta}
      />
      {/* badges fora do caminho dos controls nativos (barra inferior) */}
      <ReplayExpiry
        expiresAt={view.expiresAt}
        className="pointer-events-none absolute top-3 left-3"
      />
      <span className="bg-background/90 text-foreground pointer-events-none absolute top-3 right-3 rounded-md px-2 py-0.5 text-xs tabular-nums backdrop-blur">
        {formatDuration(displayDuration)}
      </span>
    </div>
  )
}

export function ReplayDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const currentUser = useCurrentUser()
  const replayQuery = useReplay(id)
  const view = replayQuery.data

  const {
    download,
    isPending: isDownloadPending,
    canDownload,
  } = useReplayDownload(id)

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const deleteMutation = useDeleteReplay()

  function openDeleteDialog() {
    // clears the error from a previous attempt
    deleteMutation.reset()
    setDeleteDialogOpen(true)
  }

  // the route answers 404 for anything that is not available: unknown id,
  // expired or removed, so all three land on the same screen
  const isNotFoundError =
    Axios.isAxiosError(replayQuery.error) &&
    replayQuery.error.response?.status === 404
  const isLoading = Boolean(id) && replayQuery.isPending
  const isError = replayQuery.isError && !isNotFoundError
  const notFound = !id || isNotFoundError

  // only CLI and ADM can see the delete action
  const canDelete = currentUser.data?.role
    ? DELETE_ROLES.includes(currentUser.data.role)
    : false

  async function handleDelete(body: DeleteReplayBody) {
    if (!id) return

    try {
      await deleteMutation.mutateAsync({ id, body })
      setDeleteDialogOpen(false)
      // navigate before the cache invalidation, or the screen tries to render
      // a replay that just turned into 404
      navigate('/app/replays', { replace: true })
    } catch {
      // error is handled by the dialog via deleteMutation.error
    }
  }

  return (
    <div className={SHELL}>
      <Button asChild variant="ghost" size="sm" className="shrink-0 self-start">
        <Link to="/app/replays">
          <ArrowLeft className="size-4" />
          Voltar para replays
        </Link>
      </Button>

      {isLoading ? (
        <Card className={CARD}>
          <Skeleton
            className={`${DEFAULT_ASPECT} w-full rounded-none lg:aspect-auto lg:size-full`}
          />
          {/* same column as the loaded card: title line box, two meta rows and
              the two stacked buttons, so the details do not grow on arrival */}
          <div className="flex min-h-0 flex-col gap-4 p-5 md:p-6">
            <div className="flex h-[calc(clamp(1.25rem,2.5vw,1.75rem)*1.25)] items-center">
              <Skeleton className="h-5 w-2/3" />
            </div>
            <div className="grid gap-2">
              <div className="flex h-5 items-center">
                <Skeleton className="h-3.5 w-1/3" />
              </div>
              <div className="flex h-5 items-center">
                <Skeleton className="h-3.5 w-1/2" />
              </div>
            </div>
            <div className="flex flex-col gap-2 lg:mt-auto">
              <Skeleton className="h-touch-min dense:h-9 w-full" />
              <Skeleton className="h-touch-min dense:h-9 w-full" />
            </div>
          </div>
        </Card>
      ) : isError ? (
        <div className="grid min-h-0 flex-1 place-content-center">
          <QueryErrorState
            title="Não foi possível carregar o replay"
            error={replayQuery.error}
            onRetry={() => void replayQuery.refetch()}
            isRetrying={replayQuery.isFetching}
          />
        </div>
      ) : notFound ? (
        <div className="grid min-h-0 flex-1 place-content-center">
          <EmptyState
            ilustracao="replay-expirado"
            title="Replay não encontrado"
            description="O link pode estar errado, ou o replay expirou ou foi removido."
            action={
              <Button asChild variant="brandOutline">
                <Link to="/app/replays">Voltar à lista</Link>
              </Button>
            }
          />
        </div>
      ) : view ? (
        <Card className={CARD}>
          <ReplayPlayerView
            view={view}
            resolveMediaUrl={resolveMediaUrl}
            formatDuration={formatDuration}
          />

          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto p-5 md:p-6">
            <h1 className="text-tg-brand-text text-[clamp(1.25rem,2.5vw,1.75rem)] leading-tight font-bold">
              {view.court.nome}
            </h1>

            <dl className="text-muted-foreground grid gap-2 text-sm">
              <div className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" aria-hidden />
                <dt className="sr-only">Cidade</dt>
                <dd>{view.city}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="size-4 shrink-0" aria-hidden />
                <dt className="sr-only">Data</dt>
                <dd>
                  {dateFormatter.format(new Date(view.recordedAt))} ·{' '}
                  {timeFormatter.format(new Date(view.recordedAt))}
                </dd>
              </div>
            </dl>

            {/* ação primária ancorada no fim da coluna em telas largas */}
            <div className="flex flex-col gap-2 lg:mt-auto">
              <Button
                variant="brand"
                className="w-full"
                loading={isDownloadPending}
                disabled={!canDownload}
                onClick={() => download()}
              >
                <Download className="size-4" />
                Baixar replay
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() =>
                  void shareReplay(view.id, `Replay de ${view.court.nome}`)
                }
              >
                <Share2 className="size-4" />
                Compartilhar
              </Button>
              {canDelete ? (
                <Button
                  variant="ghost"
                  className="text-danger hover:text-danger w-full"
                  onClick={openDeleteDialog}
                >
                  <Trash2 className="size-4" />
                  Excluir replay
                </Button>
              ) : null}
            </div>
          </div>
        </Card>
      ) : null}

      {view ? (
        <DeleteReplayDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          replayTitle={view.court.nome}
          onConfirm={handleDelete}
          isPending={deleteMutation.isPending}
          error={deleteMutation.error}
        />
      ) : null}
    </div>
  )
}
