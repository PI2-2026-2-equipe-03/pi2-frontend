import { LayoutGrid, List, MapPin, Search, X } from 'lucide-react'
import { type ReactNode, useId } from 'react'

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

import type { InventoryView } from './arena-inventory'

const ALL_CITIES = 'todas'

type CityCount = Record<string, number>

type ArenaFilterBarProps = {
  query: string
  onQueryChange: (value: string) => void
  city: string
  cities: string[]
  cityCounts: CityCount
  onCityChange: (city: string) => void
  /** arenas the server returned for the filters, across all pages */
  total: number
  view: InventoryView
  onViewChange: (view: InventoryView) => void
  onClear: () => void
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <TechnicalLabel>{label}</TechnicalLabel>
      {children}
    </div>
  )
}

// both filters run on the server (GET /arenas/mine takes `q` and `cidade`), so
// the count is the server's total, not what the page happens to hold
export function ArenaFilterBar({
  query,
  onQueryChange,
  city,
  cities,
  cityCounts,
  onCityChange,
  total,
  view,
  onViewChange,
  onClear,
}: ArenaFilterBarProps) {
  const searchId = useId()
  const active = Boolean(query || city)
  // a city from a stale url still has to be selectable
  const options = city && !cities.includes(city) ? [city, ...cities] : cities

  return (
    <div role="search" className="flex flex-col gap-4">
      <div className="relative">
        <label htmlFor={searchId} className="sr-only">
          Buscar arena pelo nome
        </label>
        <Search
          aria-hidden="true"
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
        />
        <Input
          id={searchId}
          type="search"
          autoComplete="off"
          placeholder="Buscar arena pelo nome"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && query) {
              event.preventDefault()
              onQueryChange('')
            }
          }}
          className="pr-12 pl-9 [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Limpar busca"
            onClick={() => onQueryChange('')}
            className="absolute top-1/2 right-1 -translate-y-1/2"
          >
            <X />
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap">
        <Field label="Cidade">
          <Select
            value={city || ALL_CITIES}
            onValueChange={(value) =>
              onCityChange(value === ALL_CITIES ? '' : value)
            }
          >
            <SelectTrigger
              aria-label="Filtrar pela cidade da arena"
              className="lg:w-60"
            >
              {(() => {
                if (!city || city === ALL_CITIES)
                  return <span>Todas as cidades</span>
                const count = cityCounts[city] ?? 0
                return (
                  <span className="flex items-center gap-2">
                    <MapPin
                      aria-hidden="true"
                      className="text-muted-foreground size-4 shrink-0"
                    />
                    <span>{city}</span>
                    <span className="text-muted-foreground text-sm">
                      ({count})
                    </span>
                  </span>
                )
              })()}
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_CITIES}>Todas as cidades</SelectItem>
              {options.map((option) => {
                const count = cityCounts[option] ?? 0
                return (
                  <SelectItem key={option} value={option}>
                    <span className="flex items-center gap-2">
                      <MapPin
                        aria-hidden="true"
                        className="text-muted-foreground size-4 shrink-0"
                      />
                      <span>{option}</span>
                      <span className="text-muted-foreground ml-auto text-sm">
                        ({count})
                      </span>
                    </span>
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </Field>
        <div className="sm:col-span-2 lg:col-span-1 lg:ml-auto">
          <Field label="Visualização">
            <ArenaViewToggle value={view} onChange={onViewChange} />
          </Field>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <p
          role="status"
          aria-live="polite"
          className="text-foreground text-sm font-medium"
        >
          {total} {total === 1 ? 'arena' : 'arenas'}
          {active ? (
            <span className="text-muted-foreground font-normal">
              {' '}
              com a busca e o filtro
            </span>
          ) : null}
        </p>
        {active ? (
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={onClear}
            className="text-tg-brand-text px-0"
          >
            Limpar busca e filtro
          </Button>
        ) : null}
        <p className="text-muted-foreground text-xs sm:ml-auto">
          Nº é a posição nesta lista, não o código da arena.
        </p>
      </div>
    </div>
  )
}

// list and gallery are two views of the same set: a segmented control. radix
// lets a single toggle go empty, so an empty value is ignored
function ArenaViewToggle({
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
      aria-label="Modo de visualização das arenas"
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
