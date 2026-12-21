import { zodResolver } from '@hookform/resolvers/zod'
import { Check, ChevronsUpDown, Save } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { ImageUpload } from '@/components/image-upload'
import { SelectOptionMedia } from '@/components/select-option-media'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Slider } from '@/components/ui/slider'
import { resolveMediaUrl } from '@/lib/api/mappers'
import {
  useAllMyArenas,
  useCreatePatrocinador,
  useMyQuadras,
  useUpdatePatrocinador,
} from '@/lib/api/queries'
import { hideForbidden } from '@/lib/auth/forbidden-signal'
import { getApiErrorMessage, isForbiddenError } from '@/lib/errors'
import {
  EMPTY_PATROCINADOR_FORM,
  formatMoneyInput,
  type PatrocinadorCreateInput,
  patrocinadorCreateSchema,
  type PatrocinadorEditInput,
  patrocinadorEditSchema,
  roundScale,
  SPONSOR_MAX_SCALE,
  SPONSOR_MIN_SCALE,
  SPONSOR_SCALE_STEP,
  toCreatePatrocinadorBody,
  toUpdatePatrocinadorBody,
} from '@/lib/schemas/patrocinador-schema'
import type { PatrocinadorView, Quadra } from '@/lib/types'
import { cn } from '@/lib/utils'

import { CourtPhoto } from './court-photo'
import { SponsorScalePreview } from './sponsor-scale-preview'

// blob: vem da prévia do upload em modo mock e não passa pela API
function previewLogoUrl(imageUrl: string | null | undefined): string {
  if (!imageUrl) return ''
  return imageUrl.startsWith('blob:') ? imageUrl : resolveMediaUrl(imageUrl)
}

type PatrocinadorFormDialogProps = {
  // null = register a new sponsor. the sponsor outlives `open` so the fields
  // do not change while the dialog fades out
  patrocinador: PatrocinadorView | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus?: (event: Event) => void
}

function initialValues(
  patrocinador: PatrocinadorView | null,
): PatrocinadorCreateInput {
  if (!patrocinador) return EMPTY_PATROCINADOR_FORM
  return {
    name: patrocinador.nome,
    imageUrl: patrocinador.fotoUrl ?? '',
    duration: patrocinador.duracao,
    scale: patrocinador.escala,
    value: patrocinador.valor,
    courtIds: patrocinador.quadraIds.length > 0 ? patrocinador.quadraIds : [],
  }
}

type PatrocinadorFormProps = Pick<
  PatrocinadorFormDialogProps,
  'patrocinador' | 'onOpenChange'
>

export function PatrocinadorFormDialog({
  patrocinador,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: PatrocinadorFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle className="text-tg-brand-text">
            {patrocinador
              ? `Editar ${patrocinador.nome}`
              : 'Cadastrar patrocinador'}
          </DialogTitle>
          <DialogDescription>
            {patrocinador
              ? 'Só o que você alterar é enviado.'
              : 'O selo aparece nos replays das quadras vinculadas.'}
          </DialogDescription>
        </DialogHeader>
        <PatrocinadorForm
          patrocinador={patrocinador}
          onOpenChange={onOpenChange}
        />
      </DialogContent>
    </Dialog>
  )
}

function PatrocinadorForm({
  patrocinador,
  onOpenChange,
}: PatrocinadorFormProps) {
  const quadrasQuery = useMyQuadras()
  const arenasQuery = useAllMyArenas()
  const initial = initialValues(patrocinador)
  const create = useCreatePatrocinador()
  const update = useUpdatePatrocinador()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const isPending = create.isPending || update.isPending
  const isCreate = !patrocinador

  const resolver = isCreate
    ? zodResolver(patrocinadorCreateSchema)
    : zodResolver(patrocinadorEditSchema)

  const form = useForm<PatrocinadorCreateInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: resolver as any,
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      ...initial,
      // the value field holds text while typing (the resolver turns it into a
      // number), so the default is text too: blank on create, "1500,50" on edit
      value: (isCreate
        ? ''
        : formatMoneyInput(initial.value)) as unknown as number,
    },
  })

  async function onSubmit(values: PatrocinadorCreateInput) {
    setSubmitError(null)
    try {
      if (!patrocinador) {
        const body = toCreatePatrocinadorBody(values as PatrocinadorCreateInput)
        await create.mutateAsync(body)
        toast.success('Patrocinador cadastrado com sucesso')
        onOpenChange(false)
        return
      }
      const body = toUpdatePatrocinadorBody(
        values as PatrocinadorEditInput,
        initial,
      )
      if (Object.keys(body).length === 0) {
        toast.info('Nenhuma alteração para salvar')
        onOpenChange(false)
        return
      }
      await update.mutateAsync({ id: patrocinador.id, body })
      toast.success('Patrocinador atualizado com sucesso')
      onOpenChange(false)
    } catch (error) {
      if (isForbiddenError(error)) {
        hideForbidden()
        setSubmitError(
          'Você não tem permissão para vincular este patrocinador a uma destas quadras.',
        )
        return
      }
      setSubmitError(
        getApiErrorMessage(
          error,
          patrocinador
            ? 'Não foi possível salvar o patrocinador. Tente novamente.'
            : 'Não foi possível cadastrar o patrocinador. Tente novamente.',
        ),
      )
    }
  }

  const arenaByName = useMemo(
    () => new Map((arenasQuery.data ?? []).map((a) => [a.id, a.nome])),
    [arenasQuery.data],
  )
  const arenaById = useMemo(
    () => new Map((arenasQuery.data ?? []).map((a) => [a.id, a])),
    [arenasQuery.data],
  )

  const quadraOptions = useMemo(
    () =>
      (quadrasQuery.data ?? []).map((quadra) => {
        const arenaNome =
          arenaByName.get(quadra.arenaId) ?? 'arena desconhecida'
        const arena = quadra.arenaId ? arenaById.get(quadra.arenaId) : null
        return {
          id: quadra.id,
          quadra,
          arena: arena ? { nome: arena.nome, fotoUrl: arena.fotoUrl } : null,
          arenaNome,
          label: `${quadra.nome} (${arenaNome})`,
        }
      }),
    [quadrasQuery.data, arenaById, arenaByName],
  )

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        aria-label={
          patrocinador ? 'Editar patrocinador' : 'Cadastrar patrocinador'
        }
        className="flex min-h-0 flex-col gap-4"
      >
        <DialogBody>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nome</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="off"
                    disabled={isPending}
                    placeholder="Ex.: Posto do Zé"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="imageUrl"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="image-upload-sponsor">
                  Logo do patrocinador
                </Label>
                <ImageUpload
                  context="sponsor"
                  label="Logo do patrocinador"
                  value={field.value ?? ''}
                  onChange={(value) => field.onChange(value ?? '')}
                  onUploadingChange={setIsUploading}
                  disabled={isPending}
                />
                <p className="text-muted-foreground text-xs">
                  Aceita PNG, JPG, WebP até 5 MB. O logo aparece como selo nos
                  replays das quadras vinculadas.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="scale"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between gap-2">
                  <Label id="sponsor-scale-label">Escala da logo</Label>
                  <span className="text-foreground text-sm tabular-nums">
                    {Math.round(field.value * 100)}%
                  </span>
                </div>
                <FormControl>
                  <Slider
                    aria-labelledby="sponsor-scale-label"
                    min={SPONSOR_MIN_SCALE}
                    max={SPONSOR_MAX_SCALE}
                    step={SPONSOR_SCALE_STEP}
                    disabled={isPending}
                    value={[field.value]}
                    onValueChange={([scale]) =>
                      field.onChange(roundScale(scale))
                    }
                    onBlur={field.onBlur}
                  />
                </FormControl>
                <SponsorScalePreview
                  logoUrl={previewLogoUrl(form.watch('imageUrl'))}
                  scale={field.value}
                />
                <FormMessage />
                <p className="text-muted-foreground text-xs">
                  Tamanho da logo no replay, em relação ao máximo (100%). Vale
                  para todas as quadras vinculadas.
                </p>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="duration"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Duração do selo (segundos)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min="1"
                    max="30"
                    step="1"
                    disabled={isPending}
                    placeholder="10"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
                <p className="text-muted-foreground text-xs">
                  Tempo que o selo fica na tela durante o replay (máx. 30s).
                </p>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="value"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Valor (R$)</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    disabled={isPending}
                    placeholder="0,00"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
                <p className="text-muted-foreground text-xs">
                  Valor do patrocínio em reais.
                </p>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="courtIds"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Quadras vinculadas</FormLabel>
                <FormControl>
                  <PatrocinadorQuadraSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={quadraOptions}
                    disabled={isPending}
                  />
                </FormControl>
                <FormMessage />
                <p className="text-muted-foreground text-xs">
                  Selecione as quadras onde o selo aparecerá. Apenas quadras que
                  você gerencia estão listadas.
                </p>
              </FormItem>
            )}
          />
        </DialogBody>
        {submitError && (
          <div className="text-destructive text-sm" role="alert">
            {submitError}
          </div>
        )}
        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending || isUploading}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            loading={isPending || isUploading}
            loadingText={isUploading ? 'Enviando imagem…' : 'Salvando…'}
          >
            <Save className="mr-2 size-4" aria-hidden />
            {isUploading
              ? 'Enviando imagem…'
              : patrocinador
                ? 'Salvar alterações'
                : 'Cadastrar'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  )
}

// quadra selector with search over the management list (CLI-scoped)
type QuadraOption = {
  id: string
  quadra: Quadra
  arenaNome: string
  label: string
  arena: Pick<import('@/lib/types').Arena, 'nome' | 'fotoUrl'> | null
}

interface PatrocinadorQuadraSelectProps {
  value: string[] | undefined
  onChange: (ids: string[]) => void
  options: readonly QuadraOption[]
  disabled?: boolean
}

function PatrocinadorQuadraSelect({
  value,
  onChange,
  options,
  disabled,
}: PatrocinadorQuadraSelectProps) {
  const [open, setOpen] = useState(false)
  const selectedIds = value ?? []
  const selectedOptions = options.filter((o) => selectedIds.includes(o.id))

  return (
    <div className="grid gap-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              'w-full justify-between font-normal',
              selectedIds.length === 0 && 'text-muted-foreground',
            )}
            disabled={disabled}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate">
                {selectedIds.length === 0
                  ? 'Selecione as quadras'
                  : `${selectedIds.length} quadra${selectedIds.length > 1 ? 's' : ''} selecionada${selectedIds.length > 1 ? 's' : ''}`}
              </span>
            </span>
            <ChevronsUpDown
              className="size-4 shrink-0 opacity-50"
              aria-hidden
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] min-w-72 p-0"
        >
          <Command>
            <CommandInput placeholder="Buscar quadra por nome…" />
            <CommandList>
              <CommandEmpty>Nenhuma quadra encontrada.</CommandEmpty>
              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.id}
                    value={option.label}
                    onSelect={() => {
                      const next = selectedIds.includes(option.id)
                        ? selectedIds.filter((id) => id !== option.id)
                        : [...selectedIds, option.id]
                      onChange(next)
                    }}
                  >
                    <Check
                      className={cn(
                        'mr-2 size-4',
                        selectedIds.includes(option.id)
                          ? 'opacity-100'
                          : 'opacity-0',
                      )}
                      aria-hidden
                    />
                    <SelectOptionMedia
                      image={
                        <CourtPhoto
                          quadra={option.quadra}
                          arena={{ nome: option.arenaNome, fotoUrl: null }}
                          informative
                        />
                      }
                      title={option.quadra.nome}
                      description={option.arenaNome}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selectedOptions.map((option) => (
            <span
              key={option.id}
              className="bg-secondary text-secondary-foreground flex items-center gap-1 rounded-full px-2 py-0.5 text-xs"
            >
              <SelectOptionMedia
                image={
                  <CourtPhoto
                    quadra={option.quadra}
                    arena={{ nome: option.arenaNome, fotoUrl: null }}
                    informative
                    className="size-6"
                  />
                }
                title={option.quadra.nome}
                description={option.arenaNome}
              />
              <button
                type="button"
                onClick={() =>
                  onChange(selectedIds.filter((id) => id !== option.id))
                }
                className="flex size-3 items-center justify-center rounded-full hover:opacity-70"
                aria-label={`Remover ${option.label}`}
              >
                <Check className="size-3" aria-hidden />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
