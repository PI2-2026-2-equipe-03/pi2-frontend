import {
  Calendar,
  Download,
  MapPin,
  MoreVertical,
  Play,
  Share2,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { DeleteReplayDialog } from '@/components/delete-replay-dialog'
import { ReplayExpiry } from '@/components/replay-expiry'
import { ReplayThumb } from '@/components/replay-thumb'
import { SponsorBadge } from '@/components/sponsor-badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { resolveMediaUrl } from '@/lib/api/mappers'
import { useCurrentUser, useDeleteReplay } from '@/lib/api/queries'
import type { DeleteReplayBody } from '@/lib/api/replays'
import { formatDuration } from '@/lib/dates'
import { shareReplay } from '@/lib/share-replay'
import type { ReplayView, UserRole } from '@/lib/types'
import { useReplayDownload } from '@/lib/use-replay-download'

// roles that can delete replays: CLI (manager) and ADM (administrator)
const DELETE_ROLES: readonly UserRole[] = ['CLI', 'ADM']

type ReplayCardProps = {
  replay: ReplayView
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
})

export function ReplayCard({ replay }: ReplayCardProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const currentUser = useCurrentUser()
  const deleteMutation = useDeleteReplay()

  const canDelete = currentUser.data?.role
    ? DELETE_ROLES.includes(currentUser.data.role)
    : false

  const recorded = new Date(replay.recordedAt)
  const title = `${replay.arena.nome} · ${replay.court.nome}`
  const detailHref = `/app/replays/${replay.id}`
  const watchUrl = resolveMediaUrl(replay.arquivoUrl)

  const { download, isPending } = useReplayDownload(replay.id)

  function openDeleteDialog() {
    // clears the error from a previous attempt; without it the dialog would
    // reopen showing a stale failure
    deleteMutation.reset()
    setDeleteDialogOpen(true)
  }

  async function handleDelete(body: DeleteReplayBody) {
    await deleteMutation.mutateAsync({ id: replay.id, body })
    // only reached on 200: a failure leaves the dialog open with the message
    setDeleteDialogOpen(false)
  }

  return (
    <Card className="group border-border/60 shadow-card hover:border-tg-brand-blue/40 hover:shadow-card-hover has-focus-visible:ring-ring/70 relative cursor-pointer overflow-hidden rounded-2xl py-0 transition-all duration-200 hover:-translate-y-0.5 has-focus-visible:ring-4">
      {/* stretched link: o card inteiro navega sem aninhar os botões num anchor */}
      <Link
        to={detailHref}
        aria-label={`Abrir replay de ${title}`}
        className="absolute inset-0 z-10 focus-visible:outline-none"
      />

      <div className="relative aspect-video overflow-hidden">
        {/* blurred background from the same image */}
        <ReplayThumb
          src={watchUrl}
          poster={resolveMediaUrl(replay.thumbnailUrl)}
          className="absolute inset-0 -z-10 size-full scale-110 object-cover blur-lg transition-transform duration-500 group-hover:scale-115"
          alt=""
          aria-hidden
        />
        {/* foreground: full frame with object-contain */}
        <ReplayThumb
          src={watchUrl}
          poster={resolveMediaUrl(replay.thumbnailUrl)}
          className="size-full object-contain transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />

        <span
          aria-hidden
          // mobile: cta sempre visível (não há hover). md+: hover-reveal.
          className="bg-tg-brand-blue/90 group-hover:bg-tg-brand-blue pointer-events-none absolute inset-0 m-auto flex size-14 items-center justify-center rounded-full text-white opacity-100 shadow-lg transition-opacity duration-300 md:opacity-0 md:group-hover:opacity-100"
        >
          <Play className="size-6 fill-current" />
        </span>

        <span className="bg-background/90 text-foreground absolute right-2 bottom-2 rounded-md px-2 py-0.5 text-xs tabular-nums backdrop-blur">
          {formatDuration(replay.duration)}
        </span>

        {replay.sponsor ? (
          <SponsorBadge
            nome={replay.sponsor.nome}
            fotoUrl={replay.sponsor.fotoUrl}
            className="absolute top-2 right-2"
          />
        ) : null}

        <div className="absolute top-2 left-2">
          <ReplayExpiry expiresAt={replay.expiresAt} />
        </div>
      </div>

      <div className="space-y-2 p-4">
        <p className="text-foreground group-hover:text-tg-brand-text line-clamp-1 font-semibold tracking-tight transition-colors">
          {title}
        </p>
        <div className="text-muted-foreground flex flex-col gap-1 text-sm">
          <span className="flex items-center gap-1">
            <MapPin className="size-3.5 shrink-0" />
            <span className="line-clamp-1">{replay.city}</span>
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="size-3.5 shrink-0" />
            {dateFormatter.format(recorded)} · {timeFormatter.format(recorded)}
          </span>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span
            aria-hidden
            className="text-muted-foreground group-hover:text-tg-brand-text flex items-center gap-1.5 text-sm font-medium transition-colors"
          >
            <Play className="size-3.5" />
            Ver replay
          </span>
          {/* z acima do stretched link pra que as ações recebam o clique */}
          <div className="relative z-20 flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              loading={isPending}
              aria-label={`Baixar replay de ${title}`}
              onClick={() => download()}
            >
              <Download className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Compartilhar replay de ${title}`}
              onClick={() => void shareReplay(replay.id, title)}
            >
              <Share2 className="size-4" />
            </Button>
            {canDelete ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Ações para ${title}`}
                  >
                    <MoreVertical className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={5}>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={openDeleteDialog}
                  >
                    <Trash2 className="size-4" />
                    Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </div>
      </div>

      <DeleteReplayDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        replayTitle={title}
        onConfirm={handleDelete}
        isPending={deleteMutation.isPending}
        error={deleteMutation.error}
      />
    </Card>
  )
}
