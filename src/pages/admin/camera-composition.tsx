import Axios from 'axios'
import { ArrowLeft, RotateCcw, Save } from 'lucide-react'
import { useEffect, useMemo, useReducer, useState } from 'react'
import { Link, useBlocker, useParams } from 'react-router-dom'
import { toast } from 'sonner'

import { EditorialPageHeader } from '@/components/editorial-page-header'
import { EmptyState } from '@/components/empty-state'
import { ImageUpload } from '@/components/image-upload'
import { Notice } from '@/components/notice'
import { QueryErrorState } from '@/components/query-error-state'
import { SectionLoader } from '@/components/section-loader'
import { TechnicalCode, TechnicalLabel } from '@/components/technical-label'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMessage,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  useAllArenas,
  useCameraComposition,
  useCameras,
  usePatrocinadores,
  useQuadras,
  useResetComposition,
  useSaveComposition,
  useSetCameraFrame,
  useUpdatePatrocinador,
} from '@/lib/api/queries'
import {
  type AspectRatio,
  type Background,
  clampCrop,
  type Shortcut,
  type VideoPosition,
} from '@/lib/composition-geometry'
import { getApiErrorMessage } from '@/lib/errors'
import {
  type CompositionEditorState,
  compositionStatesEqual,
  toSaveBody,
} from '@/lib/schemas/camera-composition-schema'
import type { CompositionView } from '@/lib/types'

import { CompositionAgentStatus } from './components/composition-agent-status'
import { FALLBACK_FRAME } from './components/composition-format'
import { CompositionFrame } from './components/composition-frame'
import {
  CompositionPanel,
  type PanelSponsor,
} from './components/composition-panel'
import { CompositionPreview } from './components/composition-preview'

type EditorState = {
  // what the server last sent (the base of `dirty`)
  baseline: CompositionEditorState | null
  draft: CompositionEditorState | null
  // sponsor scale edits, by id; only the ones the admin touched
  scales: Record<string, number>
  // dataUpdatedAt of the load that produced `baseline`
  stamp: number
}

type EditorAction =
  | { type: 'load'; state: CompositionEditorState; stamp: number }
  | { type: 'draft'; state: CompositionEditorState }
  | { type: 'scale'; id: string; scale: number }

function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'load':
      return {
        baseline: action.state,
        draft: action.state,
        scales: {},
        stamp: action.stamp,
      }
    case 'draft':
      return { ...state, draft: action.state }
    case 'scale':
      return {
        ...state,
        scales: { ...state.scales, [action.id]: action.scale },
      }
  }
}

const EMPTY_EDITOR: EditorState = {
  baseline: null,
  draft: null,
  scales: {},
  stamp: 0,
}

const toEditorState = (view: CompositionView): CompositionEditorState => ({
  aspectRatio: view.aspectRatio,
  crop: { ...view.crop },
  videoPosition: view.videoPosition,
  background: view.background,
})

type ConfirmProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  loading?: boolean
  loadingText?: string
  destructive?: boolean
  onConfirm: () => void
}

// not AlertDialogAction on purpose: it closes on click, and the reset waits
// for the api before closing
function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancelar',
  loading,
  loadingText,
  destructive,
  onConfirm,
}: ConfirmProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-tg-brand-text">
            {title}
          </AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogMessage>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogMessage>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>
            {cancelLabel}
          </AlertDialogCancel>
          <Button
            type="button"
            variant={destructive ? 'destructive' : 'default'}
            loading={loading}
            loadingText={loadingText}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function PageLoading() {
  return (
    <div role="status" aria-busy="true" className="flex justify-center py-24">
      <span className="sr-only">Carregando o enquadramento…</span>
      <SectionLoader />
    </div>
  )
}

const BACK_LINK = '/admin/quadras'

function BackLink() {
  return (
    <Button asChild variant="ghost" size="sm" className="-ml-3 self-start">
      <Link to={BACK_LINK}>
        <ArrowLeft />
        Voltar ao inventário
      </Link>
    </Button>
  )
}

// camera framing editor (ADM only: RequireRole in the router, and the backend
// refuses a gestor too). dragging and the sliders only edit the draft; the api
// is called by Salvar
export function AdminCameraComposition() {
  const { cameraId } = useParams<{ cameraId: string }>()
  const composition = useCameraComposition(cameraId)
  const cameras = useCameras()
  const quadras = useQuadras()
  const arenas = useAllArenas()
  const patrocinadores = usePatrocinadores()

  const saveMutation = useSaveComposition(cameraId ?? '')
  const resetMutation = useResetComposition(cameraId ?? '')
  const frameMutation = useSetCameraFrame(cameraId ?? '')
  const updateSponsor = useUpdatePatrocinador()

  const [editor, dispatch] = useReducer(editorReducer, EMPTY_EDITOR)
  const [saving, setSaving] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [reloadOpen, setReloadOpen] = useState(false)

  const view = composition.data
  // seeds (and re-seeds, after a save or a reload) the draft from the server
  if (view && composition.dataUpdatedAt !== editor.stamp) {
    dispatch({
      type: 'load',
      state: toEditorState(view),
      stamp: composition.dataUpdatedAt,
    })
  }

  const camera = cameras.data?.find((c) => c.id === cameraId)
  const quadra = quadras.data?.find((q) => q.id === camera?.quadraId)
  const arena = arenas.data?.find((a) => a.id === quadra?.arenaId)

  const courtSponsors = useMemo(
    () =>
      (patrocinadores.data ?? []).filter(
        (p) => quadra && p.quadraIds.includes(quadra.id),
      ),
    [patrocinadores.data, quadra],
  )
  const sponsorRows: PanelSponsor[] = courtSponsors.map((p) => ({
    id: p.id,
    name: p.nome,
    imageUrl: p.fotoUrl,
    scale: editor.scales[p.id] ?? p.escala,
  }))
  const dirtySponsors = courtSponsors.filter(
    (p) =>
      editor.scales[p.id] !== undefined && editor.scales[p.id] !== p.escala,
  )

  const draft = editor.draft
  const compositionDirty =
    draft !== null &&
    editor.baseline !== null &&
    !compositionStatesEqual(draft, editor.baseline)
  const dirty = compositionDirty || dirtySponsors.length > 0

  // leaving with a draft: router navigation and tab close/reload
  const blocker = useBlocker(dirty && !saving)
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (composition.isPending && composition.fetchStatus !== 'idle') {
    return <PageLoading />
  }

  if (composition.isError || !view || !draft) {
    const notFound =
      Axios.isAxiosError(composition.error) &&
      composition.error.response?.status === 404
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        {notFound ? (
          <EmptyState
            ilustracao="sem-quadras"
            title="Esta câmera não existe mais"
            description="Ela foi excluída ou o endereço está incorreto."
            action={
              <Button asChild variant="brandOutline">
                <Link to={BACK_LINK}>Voltar ao inventário</Link>
              </Button>
            }
          />
        ) : (
          <QueryErrorState
            title="Não foi possível carregar o enquadramento"
            error={composition.error}
            onRetry={() => void composition.refetch()}
            isRetrying={composition.isFetching}
          />
        )}
      </div>
    )
  }

  const frameSize = view.frame ?? FALLBACK_FRAME

  // every change that can move the crop goes through the clamp, so the stored
  // center is the one the agent will cut around
  function edit(patch: Partial<CompositionEditorState>) {
    if (!draft) return
    const next = { ...draft, ...patch }
    dispatch({
      type: 'draft',
      state: {
        ...next,
        crop: clampCrop(frameSize, next.aspectRatio, next.crop),
      },
    })
  }

  function applyShortcut(shortcut: Shortcut) {
    edit({
      aspectRatio: shortcut.aspectRatio,
      crop: { x: 0.5, y: 0.5, zoom: shortcut.zoom },
    })
  }

  async function handleSave() {
    if (!draft || !view) return
    setSaving(true)
    try {
      if (compositionDirty) {
        try {
          await saveMutation.mutateAsync(toSaveBody(draft, view.version))
        } catch (error) {
          if (Axios.isAxiosError(error) && error.response?.status === 409) {
            toast.warning('Outro administrador alterou esta câmera', {
              action: {
                label: 'Recarregar',
                onClick: () => setReloadOpen(true),
              },
            })
          } else {
            toast.error(
              getApiErrorMessage(
                error,
                'Não foi possível salvar o enquadramento.',
              ),
            )
          }
          return
        }
      }
      for (const sponsor of dirtySponsors) {
        try {
          await updateSponsor.mutateAsync({
            id: sponsor.id,
            body: { scale: Math.round(editor.scales[sponsor.id] * 100) / 100 },
          })
        } catch (error) {
          toast.error(
            `${compositionDirty ? 'O enquadramento foi salvo, mas a' : 'A'} escala de ${sponsor.nome} não foi salva. ${getApiErrorMessage(error, 'Tente novamente.')}`,
          )
          return
        }
      }
      toast.success('Enquadramento salvo', {
        description:
          'Vale a partir do próximo replay depois da próxima leitura do agente.',
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleReset() {
    try {
      await resetMutation.mutateAsync()
      setResetOpen(false)
      toast.success('Enquadramento restaurado para o padrão do agente')
    } catch (error) {
      setResetOpen(false)
      toast.error(
        getApiErrorMessage(error, 'Não foi possível restaurar o padrão.'),
      )
    }
  }

  // a refetch always moves dataUpdatedAt, which re-seeds the draft above
  async function handleReload() {
    setReloadOpen(false)
    await composition.refetch()
  }

  // a url assinada só serve para medir a imagem; o backend guarda a key
  async function handleFrameUploaded(url: string | null, key?: string) {
    if (!url || !key) return
    try {
      const size = await new Promise<{ width: number; height: number }>(
        (resolve, reject) => {
          const image = new Image()
          image.onload = () =>
            resolve({ width: image.naturalWidth, height: image.naturalHeight })
          image.onerror = () => reject(new Error('imagem ilegível'))
          image.src = url
        },
      )
      await frameMutation.mutateAsync({ imageKey: key, ...size })
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'Não foi possível usar esta imagem.'),
      )
    }
  }

  const location = [arena?.nome, quadra?.nome].filter(Boolean).join(' · ')

  return (
    <div className="flex flex-col gap-6">
      <EditorialPageHeader
        compact
        kicker={location || 'Câmera'}
        title="Enquadramento"
        description={
          <>
            {camera ? (
              <>
                Câmera <TechnicalCode>{camera.identificador}</TechnicalCode>
                .{' '}
              </>
            ) : null}
            Salvar não muda o replay na hora: a composição vale a partir do
            próximo replay depois da próxima leitura do agente.
          </>
        }
      />

      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <BackLink />
          <CompositionAgentStatus composition={view} className="max-w-xl" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {dirty ? (
            <TechnicalLabel tone="brand">alterações não salvas</TechnicalLabel>
          ) : null}
          <Button
            type="button"
            variant="outline"
            disabled={view.inherited || saving}
            onClick={() => setResetOpen(true)}
          >
            <RotateCcw />
            Restaurar padrão
          </Button>
          <Button
            type="button"
            variant="brand"
            disabled={!dirty}
            loading={saving}
            loadingText="Salvando…"
            onClick={() => void handleSave()}
          >
            <Save />
            Salvar
          </Button>
        </div>
      </div>

      <div className="grid gap-x-8 gap-y-8 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_14rem_19rem]">
        <section
          aria-labelledby="frame-title"
          className="flex min-w-0 flex-col gap-3 lg:col-span-2 xl:col-span-1"
        >
          <h2 id="frame-title">
            <TechnicalLabel tone="brand">Frame da câmera</TechnicalLabel>
          </h2>
          {view.frame === null ? (
            <div className="flex flex-col gap-3">
              <Notice tone="info">
                Esta câmera ainda não tem frame. A quadra desenhada serve de
                guia; envie uma imagem da câmera para enquadrar com precisão.
              </Notice>
              <ImageUpload
                context="frame"
                label="Enviar imagem da câmera"
                value={null}
                disabled={frameMutation.isPending}
                onChange={(url, key) => void handleFrameUploaded(url, key)}
              />
            </div>
          ) : null}
          <CompositionFrame
            frame={view.frame}
            aspectRatio={draft.aspectRatio}
            crop={draft.crop}
            onCropChange={(crop) =>
              dispatch({ type: 'draft', state: { ...draft, crop } })
            }
          />
        </section>

        <section
          aria-labelledby="preview-title"
          className="flex min-w-0 flex-col gap-3"
        >
          <h2 id="preview-title">
            <TechnicalLabel tone="brand">Prévia 9:16</TechnicalLabel>
          </h2>
          <CompositionPreview
            frame={view.frame}
            aspectRatio={draft.aspectRatio}
            videoPosition={draft.videoPosition}
            background={draft.background}
            crop={draft.crop}
            logos={sponsorRows.map((s) => ({
              id: s.id,
              url: s.imageUrl ?? '',
              scale: s.scale,
            }))}
          />
        </section>

        <section
          aria-labelledby="panel-title"
          className="flex min-w-0 flex-col gap-3"
        >
          <h2 id="panel-title">
            <TechnicalLabel tone="brand">Controles</TechnicalLabel>
          </h2>
          <CompositionPanel
            state={draft}
            disabled={saving}
            sponsors={sponsorRows}
            onShortcut={applyShortcut}
            onAspectRatio={(aspectRatio: AspectRatio) => edit({ aspectRatio })}
            onZoom={(zoom) => edit({ crop: { ...draft.crop, zoom } })}
            onVideoPosition={(videoPosition: VideoPosition) =>
              edit({ videoPosition })
            }
            onBackground={(background: Background) => edit({ background })}
            onSponsorScale={(id, scale) =>
              dispatch({ type: 'scale', id, scale })
            }
          />
        </section>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={(open) => !resetMutation.isPending && setResetOpen(open)}
        title="Restaurar o padrão do agente?"
        description="A composição desta câmera será apagada e o agente volta a usar a configuração dele a partir do próximo replay depois da próxima leitura."
        confirmLabel="Restaurar padrão"
        loading={resetMutation.isPending}
        loadingText="Restaurando…"
        destructive
        onConfirm={() => void handleReset()}
      />

      <ConfirmDialog
        open={reloadOpen}
        onOpenChange={setReloadOpen}
        title="Recarregar e descartar o rascunho?"
        description="Suas alterações não salvas serão perdidas e a tela mostrará a versão que o outro administrador salvou."
        confirmLabel="Recarregar"
        onConfirm={() => void handleReload()}
      />

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => {
          if (!open && blocker.state === 'blocked') blocker.reset()
        }}
        title="Sair sem salvar?"
        description="Há alterações de enquadramento que ainda não foram salvas. Se sair agora, elas serão perdidas."
        confirmLabel="Sair sem salvar"
        cancelLabel="Continuar editando"
        destructive
        onConfirm={() => {
          if (blocker.state === 'blocked') blocker.proceed()
        }}
      />
    </div>
  )
}
