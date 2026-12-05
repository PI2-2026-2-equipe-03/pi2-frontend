import { zodResolver } from '@hookform/resolvers/zod'
import { Check, ChevronsUpDown, Loader2, Save } from 'lucide-react'
import { type RefObject, useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { ImageUpload } from '@/components/image-upload'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import {
  useAllMyArenas,
  useCreateQuadra,
  useUpdateQuadra,
} from '@/lib/api/queries'
import { hideForbidden } from '@/lib/auth/forbidden-signal'
import { getApiErrorMessage, isForbiddenError } from '@/lib/errors'
import {
  EMPTY_QUADRA_FORM,
  type QuadraInput,
  quadraSchema,
  toCreateQuadraBody,
  toUpdateQuadraBody,
} from '@/lib/schemas/quadra-schema'
import type { Arena, Quadra } from '@/lib/types'
import { DESKTOP_QUERY, useMediaQuery } from '@/lib/use-media-query'
import { cn } from '@/lib/utils'

type QuadraFormDialogProps = {
  quadra: Quadra | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus?: (event: Event) => void
}

function initialValues(quadra: Quadra | null, arenas: Arena[]): QuadraInput {
  if (!quadra) {
    const firstArena = arenas[0]?.id ?? ''
    return { ...EMPTY_QUADRA_FORM, arenaId: firstArena }
  }
  return {
    arenaId: quadra.arenaId,
    nome: quadra.nome,
    fotoUrl: quadra.fotoUrl,
    disponivel: quadra.disponivel,
  }
}

// ImageUpload does not expose its internal upload state (known defect, to be
// fixed in the component later): observe the "Enviando imagem" status overlay
// it renders while a file is in flight, so the submit can be blocked without
// touching the component
function useUploadInProgress(ref: RefObject<HTMLDivElement | null>): boolean {
  const [isUploading, setIsUploading] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const overlay = '[role="status"][aria-label="Enviando imagem"]'
    const sync = () => setIsUploading(node.querySelector(overlay) !== null)
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(node, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      setIsUploading(false)
    }
  }, [ref])

  return isUploading
}

type QuadraFormProps = Pick<QuadraFormDialogProps, 'quadra' | 'onOpenChange'>

function QuadraForm({ quadra, onOpenChange }: QuadraFormProps) {
  const arenasQuery = useAllMyArenas()
  const arenas = arenasQuery.data ?? []
  const initial = initialValues(quadra, arenas)
  const create = useCreateQuadra()
  const update = useUpdateQuadra()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const uploadRef = useRef<HTMLDivElement | null>(null)
  const isUploading = useUploadInProgress(uploadRef)
  const isPending = create.isPending || update.isPending

  const form = useForm<QuadraInput>({
    resolver: zodResolver(quadraSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: initial,
  })

  async function onSubmit(values: QuadraInput) {
    setSubmitError(null)
    try {
      if (!quadra) {
        const body = toCreateQuadraBody(values)
        await create.mutateAsync(body)
        toast.success('Quadra cadastrada com sucesso')
        onOpenChange(false)
        return
      }
      const body = toUpdateQuadraBody(values, initial)
      if (Object.keys(body).length === 0) {
        toast.info('Nenhuma alteração para salvar')
        onOpenChange(false)
        return
      }
      await update.mutateAsync({ id: quadra.id, body })
      toast.success('Quadra atualizada com sucesso')
      onOpenChange(false)
    } catch (error) {
      if (isForbiddenError(error)) {
        hideForbidden()
        setSubmitError('Você não é o gestor desta quadra.')
        return
      }
      setSubmitError(
        getApiErrorMessage(
          error,
          quadra
            ? 'Não foi possível salvar a quadra. Tente novamente.'
            : 'Não foi possível cadastrar a quadra. Tente novamente.',
        ),
      )
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        aria-label={quadra ? 'Editar quadra' : 'Cadastrar quadra'}
        className="grid gap-4"
      >
        <FormField
          control={form.control}
          name="arenaId"
          render={({ field }) =>
            quadra ? (
              // the backend PATCH has no arenaId: a quadra never changes arena
              <FormItem>
                <FormLabel>Arena</FormLabel>
                <FormControl>
                  <Input
                    disabled
                    value={arenas.find((a) => a.id === field.value)?.nome ?? ''}
                    aria-label="Arena da quadra (não editável)"
                  />
                </FormControl>
              </FormItem>
            ) : (
              <QuadraArenaSelect
                value={field.value}
                onChange={field.onChange}
                arenas={arenas}
                disabled={isPending}
              />
            )
          }
        />
        <FormField
          control={form.control}
          name="nome"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nome</FormLabel>
              <FormControl>
                <Input
                  autoComplete="off"
                  disabled={isPending}
                  placeholder="Ex.: Quadra 01"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="fotoUrl"
          render={({ field }) => (
            <FormItem>
              <Label htmlFor="image-upload-court">Foto da quadra</Label>
              <div ref={uploadRef}>
                <ImageUpload
                  context="court"
                  label="Foto da quadra"
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isPending}
                />
              </div>
              <p className="text-muted-foreground text-xs">
                Opcional: dá para salvar a quadra sem foto e enviar depois.
              </p>
              <FormMessage />
            </FormItem>
          )}
        />
        {!quadra ? null : (
          <FormField
            control={form.control}
            name="disponivel"
            render={({ field }) => (
              <FormItem className="rounded-lg border p-3">
                <div className="flex items-center justify-between gap-4">
                  <FormLabel className="font-normal">
                    Disponível para agendamento
                  </FormLabel>
                  <Checkbox
                    disabled={isPending}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    aria-label="Disponível para agendamento"
                  />
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {submitError ? (
          <p role="alert" className="text-destructive text-sm font-medium">
            {submitError}
          </p>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isPending || isUploading}
            aria-busy={isPending || isUploading}
          >
            {isPending ? <Loader2 className="animate-spin" /> : <Save />}
            {isUploading
              ? 'Enviando imagem…'
              : quadra
                ? 'Salvar alterações'
                : 'Cadastrar quadra'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  )
}

// arena picker reuses the combobox idiom from CityCombobox (Popover + Command),
// with the form field driving the value
function QuadraArenaSelect({
  value,
  onChange,
  arenas,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  arenas: Arena[]
  disabled: boolean
}) {
  const [open, setOpen] = useState(false)
  const selected = arenas.find((a) => a.id === value)

  return (
    <FormItem>
      <FormLabel>Arena</FormLabel>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label="Selecione a arena"
            disabled={disabled}
            className={cn(
              'w-full justify-between font-normal',
              !selected && 'text-muted-foreground',
            )}
          >
            <span className="truncate">
              {selected?.nome ?? 'Selecione a arena'}
            </span>
            <ChevronsUpDown
              className="size-4 shrink-0 opacity-50"
              aria-hidden
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] min-w-56 p-0"
        >
          <Command>
            <CommandInput placeholder="Buscar arena…" />
            <CommandList>
              <CommandEmpty>Nenhuma arena encontrada.</CommandEmpty>
              <CommandGroup>
                {arenas.map((arena) => (
                  <CommandItem
                    key={arena.id}
                    value={arena.nome}
                    onSelect={() => {
                      onChange(arena.id)
                      setOpen(false)
                    }}
                  >
                    <Check
                      className={cn(
                        'size-4',
                        value === arena.id ? 'opacity-100' : 'opacity-0',
                      )}
                      aria-hidden
                    />
                    {arena.nome}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <FormMessage />
    </FormItem>
  )
}

// one dialog for both: the form is the same, only the submit differs
export function QuadraFormDialog({
  quadra,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: QuadraFormDialogProps) {
  const editing = quadra !== null
  const isDesktop = useMediaQuery(DESKTOP_QUERY)

  const title = editing ? `Editar ${quadra.nome}` : 'Cadastrar quadra'
  const description = editing
    ? 'Só o que você alterar é enviado. A arena não muda.'
    : 'A quadra será vinculada à arena selecionada.'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onCloseAutoFocus={onCloseAutoFocus}
        className={isDesktop ? undefined : 'max-h-[85svh] overflow-y-auto'}
      >
        <DialogHeader>
          <DialogTitle className="text-tg-brand-text">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <QuadraForm quadra={quadra} onOpenChange={onOpenChange} />
      </DialogContent>
    </Dialog>
  )
}
