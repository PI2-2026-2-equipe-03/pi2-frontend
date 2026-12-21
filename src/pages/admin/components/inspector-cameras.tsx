import { Crop, Pencil, Trash2, Video } from 'lucide-react'
import { Link } from 'react-router-dom'

import { CameraStatusLabel } from '@/components/camera-status-label'
import { TechnicalCode } from '@/components/technical-label'
import { Button } from '@/components/ui/button'
import { useCurrentUser } from '@/lib/api/queries'
import type { Camera } from '@/lib/types'

import type { CourtEntry } from './court-inventory-model'
import { InspectorEmpty } from './inspector-state'

type InspectorCamerasProps = {
  entry: CourtEntry
  onLink: () => void
  onEdit: (camera: Camera) => void
  onDelete: (camera: Camera) => void
}

// the cameras come from the page's own /cameras request (the same cache entry
// useCamerasByCourt reads), so this tab never waits and never refetches.
export function InspectorCameras({
  entry,
  onLink,
  onEdit,
  onDelete,
}: InspectorCamerasProps) {
  const { cameras } = entry
  // framing is CLI-only (B7-07); the route and the backend refuse an ADM anyway
  const { data: currentUser } = useCurrentUser()
  const canFrame = currentUser?.role === 'CLI'

  return (
    <div className="flex flex-col gap-3">
      {cameras.length === 0 ? (
        <InspectorEmpty
          ilustracao="camera-offline"
          title="Nenhuma câmera vinculada a esta quadra"
          origin="as câmeras são cadastradas aqui e ficam ligadas a uma quadra. Sem câmera vinculada, a quadra não grava replays."
        />
      ) : (
        <>
          <ul>
            {cameras.map((camera) => (
              <li
                key={camera.id}
                className="border-border flex items-center gap-2 border-b py-2"
              >
                <Video
                  aria-hidden="true"
                  className="text-muted-foreground size-4 shrink-0"
                />
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  <TechnicalCode>{camera.identificador}</TechnicalCode>
                  <CameraStatusLabel status={camera.status} />
                </div>
                {canFrame ? (
                  <Button
                    asChild
                    variant="ghost"
                    size="icon-sm"
                    title="Enquadramento"
                  >
                    <Link
                      to={`/admin/cameras/${camera.id}/enquadramento`}
                      aria-label={`Enquadramento da câmera ${camera.identificador}`}
                    >
                      <Crop />
                    </Link>
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Editar câmera ${camera.identificador}`}
                  title="Editar câmera"
                  onClick={() => onEdit(camera)}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Excluir câmera ${camera.identificador}`}
                  title="Excluir câmera"
                  onClick={() => onDelete(camera)}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground text-xs">
            O status é o cadastrado. Ele não indica se a câmera está
            transmitindo agora.
          </p>
        </>
      )}
      <Button variant="outline" onClick={onLink} className="self-start">
        <Video />
        Vincular câmera
      </Button>
    </div>
  )
}
