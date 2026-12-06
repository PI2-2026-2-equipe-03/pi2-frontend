import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { CourtGraphic } from '@/components/court-graphic'
import { InspectorPanel } from '@/components/inspector-panel'
import { TechnicalLabel } from '@/components/technical-label'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Camera } from '@/lib/types'

import { cameraSummary, type CourtEntry } from './court-inventory-model'
import { CourtPhoto } from './court-photo'
import { InspectorCameras } from './inspector-cameras'
import { InspectorLog } from './inspector-log'
import { InspectorReplays } from './inspector-replays'
import { InspectorSponsors } from './inspector-sponsors'
import { CourtAvailability } from './status-badges'

type CourtInspectorProps = {
  entry: CourtEntry | null
  onClose: () => void
  onEditCourt: (entry: CourtEntry) => void
  onDeleteCourt: (entry: CourtEntry) => void
  onLinkCamera: (entry: CourtEntry) => void
  onEditCamera: (entry: CourtEntry, camera: Camera) => void
  onDeleteCamera: (entry: CourtEntry, camera: Camera) => void
}

// the inspector: side by side from lg, drawer / full screen below (that part
// is InspectorPanel's). it keeps the last court while the sheet animates out,
// otherwise the content would vanish before the drawer closes.
export function CourtInspector({
  entry,
  onClose,
  onEditCourt,
  onDeleteCourt,
  onLinkCamera,
  onEditCamera,
  onDeleteCamera,
}: CourtInspectorProps) {
  const [shown, setShown] = useState(entry)
  if (entry && entry !== shown) setShown(entry)
  const [tab, setTab] = useState('cameras')

  const current = entry ?? shown
  // stays mounted while closed: InspectorPanel captures the opener in a layout
  // effect on `open`, and mounting already open (StrictMode re-runs it after the
  // title took focus) would capture the title instead of the row
  if (!current) {
    return (
      <InspectorPanel open={false} onOpenChange={onClose} title="">
        {null}
      </InspectorPanel>
    )
  }
  const { quadra, arena } = current

  return (
    <InspectorPanel
      open={entry !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={quadra.nome}
      kicker={arena?.nome ?? 'Arena não identificada'}
      className="lg:sticky lg:top-24 lg:max-h-[calc(100svh-7rem)]"
    >
      <div className="flex flex-col gap-4 pt-4">
        <div className="bg-muted aspect-[16/9] w-full overflow-hidden rounded-md">
          <CourtPhoto
            key={quadra.id}
            quadra={quadra}
            arena={arena}
            informative
            loading="eager"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <CourtAvailability disponivel={quadra.disponivel} />
            <span className="text-muted-foreground text-sm">
              {cameraSummary(current.cameras)}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEditCourt(current)}
            >
              <Pencil />
              Editar quadra
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDeleteCourt(current)}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 />
              Excluir quadra
            </Button>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList aria-label="Dados da quadra">
            <TabsTrigger value="cameras">Câmeras</TabsTrigger>
            <TabsTrigger value="replays">Replays</TabsTrigger>
            <TabsTrigger value="marcas">Marcas</TabsTrigger>
            <TabsTrigger value="log">Log</TabsTrigger>
          </TabsList>
          <TabsContent value="cameras">
            <InspectorCameras
              entry={current}
              onLink={() => onLinkCamera(current)}
              onEdit={(camera) => onEditCamera(current, camera)}
              onDelete={(camera) => onDeleteCamera(current, camera)}
            />
          </TabsContent>
          <TabsContent value="replays">
            <InspectorReplays key={quadra.id} courtId={quadra.id} />
          </TabsContent>
          <TabsContent value="marcas">
            <InspectorSponsors courtId={quadra.id} />
          </TabsContent>
          <TabsContent value="log">
            <InspectorLog key={quadra.id} entry={current} />
          </TabsContent>
        </Tabs>
      </div>
    </InspectorPanel>
  )
}

// lg and up reserve the column before anything is selected, so picking a
// court does not shove the list sideways
export function InspectorPlaceholder() {
  return (
    <aside
      aria-label="Detalhes da quadra"
      className="border-border text-muted-foreground hidden w-full max-w-sm shrink-0 flex-col gap-4 rounded-xl border border-dashed p-6 lg:flex"
    >
      <CourtGraphic className="max-w-48 opacity-80" />
      <TechnicalLabel>Inspetor</TechnicalLabel>
      <p className="text-sm text-pretty">
        Escolha uma quadra no inventário para ver câmeras, replays, marcas
        vinculadas e o histórico de gravação, sem sair desta página.
      </p>
    </aside>
  )
}
