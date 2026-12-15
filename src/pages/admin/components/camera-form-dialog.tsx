import { zodResolver } from '@hookform/resolvers/zod'
import { Check, ChevronsUpDown, Save } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { CameraStatusLabel } from '@/components/camera-status-label'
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useCreateCamera, useUpdateCamera } from '@/lib/api/queries'
import { hideForbidden } from '@/lib/auth/forbidden-signal'
import { cameraStatusMeta } from '@/lib/camera-status'
import { getApiErrorMessage, isForbiddenError } from '@/lib/errors'
import {
  CAMERA_STATUS_OPTIONS,
  type CameraInput,
  cameraSchema,
  EMPTY_CAMERA_FORM,
  toCreateCameraBody,
  toUpdateCameraBody,
} from '@/lib/schemas/camera-schema'
import type { Camera, Quadra } from '@/lib/types'
import { DESKTOP_QUERY, useMediaQuery } from '@/lib/use-media-query'
import { cn } from '@/lib/utils'

type CameraFormDialogProps = {
  camera: Camera | null
  quadra: Quadra | null
  // court names repeat across arenas, so the dialog names the arena too
  arenaNome?: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus?: (event: Event) => void
}

function initialValues(camera: Camera | null): CameraInput {
  if (!camera) return EMPTY_CAMERA_FORM
  return {
    quadraId: camera.quadraId,
    identificador: camera.identificador,
    status: camera.status,
  }
}

type CameraFormProps = Pick<
  CameraFormDialogProps,
  'camera' | 'quadra' | 'arenaNome' | 'onOpenChange'
>

function quadraNome(quadra: Quadra | null, arenaNome?: string | null): string {
  if (!quadra) return '—'
  return arenaNome ? `${quadra.nome} (${arenaNome})` : quadra.nome
}

function CameraForm({
  camera,
  quadra,
  arenaNome,
  onOpenChange,
}: CameraFormProps) {
  const initial = initialValues(camera)
  // ensure quadraId is populated from the quadra prop in create mode
  if (!camera && quadra) {
    initial.quadraId = quadra.id
  }
  const create = useCreateCamera()
  const update = useUpdateCamera()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const isPending = create.isPending || update.isPending

  const form = useForm<CameraInput>({
    resolver: zodResolver(cameraSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: initial,
  })

  async function onSubmit(values: CameraInput) {
    setSubmitError(null)
    try {
      if (!camera) {
        const body = toCreateCameraBody(values)
        await create.mutateAsync(body)
        toast.success('Câmera vinculada com sucesso')
        onOpenChange(false)
        return
      }
      const body = toUpdateCameraBody(values, initial)
      if (Object.keys(body).length === 0) {
        toast.info('Nenhuma alteração para salvar')
        onOpenChange(false)
        return
      }
      await update.mutateAsync({ id: camera.id, body })
      toast.success('Câmera atualizada com sucesso')
      onOpenChange(false)
    } catch (error) {
      if (isForbiddenError(error)) {
        hideForbidden()
        setSubmitError('Você não é o gestor desta câmera.')
        return
      }
      setSubmitError(
        getApiErrorMessage(
          error,
          camera
            ? 'Não foi possível salvar a câmera. Tente novamente.'
            : 'Não foi possível vincular a câmera. Tente novamente.',
        ),
      )
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        aria-label={camera ? 'Editar câmera' : 'Vincular câmera'}
        className="flex min-h-0 flex-col gap-4"
      >
        <DialogBody>
          <FormItem>
            <FormLabel>Quadra</FormLabel>
            <FormControl>
              <Input
                disabled
                value={quadraNome(quadra, arenaNome)}
                aria-label="Quadra vinculada (não editável)"
              />
            </FormControl>
          </FormItem>
          <FormField
            control={form.control}
            name="identificador"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Identificador</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="off"
                    disabled={isPending}
                    placeholder="Ex.: 1"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <CameraStatusSelect
                value={field.value}
                onChange={field.onChange}
                disabled={isPending}
              />
            )}
          />
        </DialogBody>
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
            loading={isPending}
            loadingText={camera ? 'Salvando alterações…' : 'Vinculando câmera…'}
          >
            <Save />
            {camera ? 'Salvar alterações' : 'Vincular câmera'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  )
}

// status picker follows the CityCombobox idiom (Popover + Command), with the
// form field driving the value
function CameraStatusSelect({
  value,
  onChange,
  disabled,
}: {
  value: CameraInput['status']
  onChange: (value: CameraInput['status']) => void
  disabled: boolean
}) {
  const [open, setOpen] = useState(false)
  const selected = CAMERA_STATUS_OPTIONS.find((o) => o.value === value)

  return (
    <FormItem>
      <FormLabel>Status</FormLabel>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label="Selecione o status"
            disabled={disabled}
            className={cn(
              'w-full justify-between font-normal',
              !selected && 'text-muted-foreground',
            )}
          >
            <span className="truncate">
              {selected ? (
                <CameraStatusLabel
                  status={selected.value}
                  className="text-sm"
                />
              ) : (
                'Selecione o status'
              )}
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
            <CommandInput placeholder="Buscar status…" />
            <CommandList>
              <CommandEmpty>Nenhum status encontrado.</CommandEmpty>
              <CommandGroup>
                {CAMERA_STATUS_OPTIONS.map((opt) => (
                  <CommandItem
                    key={opt.value}
                    value={opt.label}
                    onSelect={() => {
                      onChange(opt.value)
                      setOpen(false)
                    }}
                  >
                    <Check
                      className={cn(
                        'size-4',
                        value === opt.value ? 'opacity-100' : 'opacity-0',
                      )}
                      aria-hidden
                    />
                    <CameraStatusLabel status={opt.value} className="text-sm" />
                    <span className="text-muted-foreground text-2xs ml-2">
                      {cameraStatusMeta(opt.value).description}
                    </span>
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
export function CameraFormDialog({
  camera,
  quadra,
  arenaNome,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: CameraFormDialogProps) {
  const editing = camera !== null
  const isDesktop = useMediaQuery(DESKTOP_QUERY)

  const title = editing
    ? `Editar câmera ${camera.identificador}`
    : `Vincular câmera a ${quadraNome(quadra, arenaNome)}`
  const description = editing
    ? 'Só o que você alterar é enviado.'
    : `A câmera será vinculada a ${quadraNome(quadra, arenaNome)}.`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onCloseAutoFocus={onCloseAutoFocus}
        className={isDesktop ? undefined : 'max-h-[85svh]'}
      >
        <DialogHeader>
          <DialogTitle className="text-tg-brand-text">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <CameraForm
          camera={camera}
          quadra={quadra}
          arenaNome={arenaNome}
          onOpenChange={onOpenChange}
        />
      </DialogContent>
    </Dialog>
  )
}
