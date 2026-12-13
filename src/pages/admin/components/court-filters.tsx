import { LayoutGrid, List, Search, VideoOff, X } from 'lucide-react'
import { type ReactNode, type RefObject, useId } from 'react'

import { CameraStatusLabel } from '@/components/camera-status-label'
import { TechnicalLabel } from '@/components/technical-label'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

import type { InventoryView } from './court-inventory'
import {
  type AvailabilityFilter,
  type CameraFilter,
  type CourtFilters,
  EMPTY_FILTERS,
  hasActiveFilters,
} from './court-inventory-model'
import { CourtAvailability } from './status-badges'

const AVAILABILITY_OPTIONS: { value: AvailabilityFilter; label: string }[] = [
  { value: 'todas', label: 'Todas as quadras' },
  { value: 'disponivel', label: 'Disponíveis' },
  { value: 'indisponivel', label: 'Indisponíveis' },
]

const CAMERA_OPTIONS: { value: CameraFilter; label: string }[] = [
  { value: 'todas', label: 'Qualquer câmera' },
  { value: 'ativa', label: 'Câmera ativa' },
  { value: 'inativa', label: 'Câmera inativa' },
  { value: 'manutencao', label: 'Câmera em manutenção' },
  { value: 'sem-camera', label: 'Sem câmera vinculada' },
]

type CourtFiltersProps = {
  filters: CourtFilters
  onChange: (filters: CourtFilters) => void
  /** courts after the filters, and before them */
  shown: number
  total: number
  arenas: number
  searchRef: RefObject<HTMLInputElement | null>
  /** the list/gallery switch, owned by the page */
  viewToggle?: ReactNode
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <TechnicalLabel>{label}</TechnicalLabel>
      {children}
    </div>
  )
}

// search and the two filters combine (AND). the court and camera filters are
// labelled apart on purpose: availability belongs to the court, status to the
// camera, and they are different things.
export function CourtFilterBar({
  filters,
  onChange,
  shown,
  total,
  arenas,
  searchRef,
  viewToggle,
}: CourtFiltersProps) {
  const searchId = useId()
  const active = hasActiveFilters(filters)

  return (
    <div role="search" className="flex flex-col gap-4">
      <div className="relative">
        <label htmlFor={searchId} className="sr-only">
          Buscar por quadra, arena ou identificador de câmera
        </label>
        <Search
          aria-hidden="true"
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
        />
        <Input
          id={searchId}
          ref={searchRef}
          type="search"
          autoComplete="off"
          placeholder="Buscar quadra, arena ou câmera"
          value={filters.query}
          onChange={(event) =>
            onChange({ ...filters, query: event.target.value })
          }
          onKeyDown={(event) => {
            if (event.key === 'Escape' && filters.query) {
              event.preventDefault()
              onChange({ ...filters, query: '' })
            }
          }}
          className="pr-12 pl-9 [&::-webkit-search-cancel-button]:hidden"
        />
        {filters.query ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Limpar busca"
            onClick={() => {
              onChange({ ...filters, query: '' })
              searchRef.current?.focus()
            }}
            className="absolute top-1/2 right-1 -translate-y-1/2"
          >
            <X />
          </Button>
        ) : (
          <kbd
            aria-hidden="true"
            className="border-border text-muted-foreground text-2xs dense:inline-flex absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-sm border px-1.5 py-0.5 font-mono"
          >
            /
          </kbd>
        )}
      </div>

      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap">
        <Field label="Quadra">
          <Select
            value={filters.availability}
            onValueChange={(value) =>
              onChange({
                ...filters,
                availability: value as AvailabilityFilter,
              })
            }
          >
            <SelectTrigger
              aria-label="Filtrar pela disponibilidade da quadra"
              className="lg:w-52"
            >
              {(() => {
                const opt = AVAILABILITY_OPTIONS.find(
                  (o) => o.value === filters.availability,
                )
                if (!opt || opt.value === 'todas')
                  return <span>Todas as quadras</span>
                return (
                  <span className="flex items-center gap-2">
                    <CourtAvailability
                      disponivel={opt.value === 'disponivel'}
                      className="text-3xs"
                    />
                    {opt.label}
                  </span>
                )
              })()}
            </SelectTrigger>
            <SelectContent>
              {AVAILABILITY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.value === 'todas' ? (
                    option.label
                  ) : (
                    <span className="flex items-center gap-2">
                      <CourtAvailability
                        disponivel={option.value === 'disponivel'}
                        className="text-3xs"
                      />
                      {option.label}
                    </span>
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Câmera">
          <Select
            value={filters.camera}
            onValueChange={(value) =>
              onChange({ ...filters, camera: value as CameraFilter })
            }
          >
            <SelectTrigger
              aria-label="Filtrar pelo status da câmera"
              className="lg:w-60"
            >
              {(() => {
                if (!filters.camera || filters.camera === 'todas')
                  return <span>Qualquer câmera</span>
                if (filters.camera === 'sem-camera')
                  return <span>Sem câmera vinculada</span>
                const label =
                  CAMERA_OPTIONS.find((o) => o.value === filters.camera)
                    ?.label ?? filters.camera
                return (
                  <span className="flex items-center gap-2">
                    <CameraStatusLabel
                      status={filters.camera}
                      className="text-sm"
                    />
                    {label}
                  </span>
                )
              })()}
            </SelectTrigger>
            <SelectContent>
              {CAMERA_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.value === 'todas' ? (
                    option.label
                  ) : option.value === 'sem-camera' ? (
                    <span className="flex items-center gap-2">
                      <VideoOff
                        aria-hidden="true"
                        className="text-muted-foreground size-4 shrink-0"
                      />
                      {option.label}
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <CameraStatusLabel
                        status={option.value}
                        className="text-sm"
                      />
                      {option.label}
                    </span>
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {viewToggle ? (
          <div className="sm:col-span-2 lg:col-span-1 lg:ml-auto">
            <Field label="Visualização">{viewToggle}</Field>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <p
          role="status"
          aria-live="polite"
          className="text-foreground text-sm font-medium"
        >
          {active
            ? `${shown} de ${total} ${total === 1 ? 'quadra' : 'quadras'}`
            : `${total} ${total === 1 ? 'quadra' : 'quadras'}`}
          <span className="text-muted-foreground font-normal">
            {' '}
            em {arenas} {arenas === 1 ? 'arena' : 'arenas'}
          </span>
        </p>
        {active ? (
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={() => onChange(EMPTY_FILTERS)}
            className="text-tg-brand-text px-0"
          >
            Limpar busca e filtros
          </Button>
        ) : null}
        <p className="text-muted-foreground text-xs sm:ml-auto">
          Nº é a posição nesta lista, não um código da quadra.
        </p>
      </div>
    </div>
  )
}

// list and gallery are two views of the same set, so this is a segmented
// control, not navigation. radix lets a single toggle go empty: ignore that.
export function CourtViewToggle({
  value,
  onChange,
}: {
  value: InventoryView
  onChange: (view: InventoryView) => void
}) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next as InventoryView)
      }}
      aria-label="Modo de visualização do inventário"
    >
      <ToggleGroupItem value="lista" aria-label="Lista">
        <List aria-hidden="true" />
        <span className="hidden sm:inline">Lista</span>
      </ToggleGroupItem>
      <ToggleGroupItem value="galeria" aria-label="Galeria">
        <LayoutGrid aria-hidden="true" />
        <span className="hidden sm:inline">Galeria</span>
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
