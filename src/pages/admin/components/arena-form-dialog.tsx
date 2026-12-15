import { zodResolver } from '@hookform/resolvers/zod'
import { Check, ChevronsUpDown, Save, User } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { AvatarUsuario } from '@/components/avatar-usuario'
import { ImageUpload } from '@/components/image-upload'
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
import {
  useCreateArena,
  useCurrentUser,
  useManagers,
  useUpdateArena,
} from '@/lib/api/queries'
import { hideForbidden } from '@/lib/auth/forbidden-signal'
import { getApiErrorMessage, isForbiddenError } from '@/lib/errors'
import {
  type ArenaInput,
  arenaSchema,
  EMPTY_ARENA_FORM,
  toCreateArenaBody,
  toUpdateArenaBody,
} from '@/lib/schemas/arena-schema'
import type { Arena } from '@/lib/types'
import { cn } from '@/lib/utils'

type ArenaFormDialogProps = {
  // null = register a new arena. the arena outlives `open` so the fields do
  // not change while the dialog fades out
  arena: Arena | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus?: (event: Event) => void
}

function initialValues(arena: Arena | null): ArenaInput {
  if (!arena) return EMPTY_ARENA_FORM
  return {
    nome: arena.nome,
    cidade: arena.cidade,
    endereco: arena.endereco,
    fotoUrl: arena.fotoUrl,
  }
}

type ArenaFormProps = Pick<ArenaFormDialogProps, 'arena' | 'onOpenChange'>

// the picker filters client-side over one page: the manager list is small and
// GET /managers is ADM-only, so there is no public search endpoint to hit
type ManagerOption = { id: string; name: string; email: string }

interface ManagerComboboxProps {
  id?: string
  value: string | undefined
  onChange: (id: string) => void
  managers: readonly ManagerOption[]
  loading?: boolean
  loadFailed?: boolean
  onRetry?: () => void
  disabled?: boolean
}

function ManagerCombobox({
  id,
  value,
  onChange,
  managers,
  loading = false,
  loadFailed = false,
  onRetry,
  disabled = false,
}: ManagerComboboxProps) {
  const [open, setOpen] = useState(false)
  const selected = useMemo(
    () => managers.find((manager) => manager.id === value),
    [managers, value],
  )

  // construct UsuarioAvatar for AvatarUsuario (managers are always CLI role)
  const toUsuarioAvatar = (manager: ManagerOption) => ({
    id: manager.id,
    name: manager.name,
    email: manager.email,
    role: 'CLI' as const,
  })

  return (
    <div className="grid gap-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            id={id}
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              'w-full justify-between font-normal',
              !value && 'text-muted-foreground',
            )}
            disabled={disabled || loading || loadFailed}
          >
            <span className="flex min-w-0 items-center gap-2">
              {selected ? (
                <AvatarUsuario
                  usuario={toUsuarioAvatar(selected)}
                  className="size-6 shrink-0"
                  alt=""
                  mostrarPapel
                />
              ) : (
                <User className="size-4 shrink-0 opacity-50" aria-hidden />
              )}
              <span className="truncate">
                {loading
                  ? 'Carregando gestores…'
                  : loadFailed
                    ? 'Falha ao carregar gestores'
                    : selected
                      ? `${selected.name} (${selected.email})`
                      : 'Selecione o gestor'}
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
            <CommandInput placeholder="Buscar gestor por nome ou email…" />
            <CommandList>
              <CommandEmpty>Nenhum gestor encontrado.</CommandEmpty>
              <CommandGroup>
                {managers.map((manager) => (
                  <CommandItem
                    key={manager.id}
                    // cmdk filters on value: include name and email so typing
                    // matches either; append id to keep values unique
                    value={`${manager.name} ${manager.email} ${manager.id}`}
                    onSelect={() => {
                      onChange(manager.id)
                      setOpen(false)
                    }}
                  >
                    <Check
                      className={cn(
                        'mr-2 size-4',
                        manager.id === value ? 'opacity-100' : 'opacity-0',
                      )}
                      aria-hidden
                    />
                    <AvatarUsuario
                      usuario={toUsuarioAvatar(manager)}
                      className="size-6 shrink-0"
                      alt=""
                      mostrarPapel
                    />
                    <div className="ml-2 flex min-w-0 flex-col">
                      <span className="truncate">{manager.name}</span>
                      <span className="text-muted-foreground truncate text-xs">
                        {manager.email}
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {loadFailed ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-destructive text-xs">
            Não foi possível carregar a lista de gestores.
          </p>
          <Button
            type="button"
            variant="link"
            className="h-auto p-0 text-xs"
            onClick={onRetry}
          >
            Tentar de novo
          </Button>
        </div>
      ) : null}
    </div>
  )
}

// mounted only while the dialog is open (radix unmounts the content on close),
// so every opening starts from the arena as it is now and the photo preview of
// the previous one never leaks in
function ArenaForm({ arena, onOpenChange }: ArenaFormProps) {
  const initial = initialValues(arena)
  const create = useCreateArena()
  const update = useUpdateArena()
  const { data: currentUser } = useCurrentUser()
  const role = currentUser?.role
  const isAdmCreating = !arena && role === 'ADM'
  const [submitError, setSubmitError] = useState<string | null>(null)
  const isPending = create.isPending || update.isPending

  // fetch all managers for the ADM picker (one page is enough, the list is small)
  const managersQuery = useManagers({ page: 1, limit: 50 }, isAdmCreating)
  const managers = managersQuery.data?.items ?? []

  // on create by ADM the manager is mandatory: a stricter schema variant puts
  // the error under the field instead of a manual check at submit time
  const formSchema = useMemo(
    () =>
      isAdmCreating
        ? arenaSchema.extend({
            clienteId: z
              .string({ error: 'Selecione o gestor responsável pela arena.' })
              .uuid('Selecione o gestor responsável pela arena.'),
          })
        : arenaSchema,
    [isAdmCreating],
  )

  const form = useForm<ArenaInput>({
    resolver: zodResolver(formSchema),
    // same mode as the other forms: errors show when the submit is tried
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: initial,
  })

  async function onSubmit(values: ArenaInput) {
    setSubmitError(null)
    try {
      if (!arena) {
        const { data } = await create.mutateAsync(toCreateArenaBody(values))
        // the code is what the agent installer needs, so it goes in the toast
        toast.success(`Arena cadastrada. Código: ${data.codigo}`)
        onOpenChange(false)
        return
      }
      const body = toUpdateArenaBody(values, initial)
      // an empty PATCH is a 400 ("Informe ao menos um campo"): nothing to send
      if (Object.keys(body).length === 0) {
        toast.info('Nenhuma alteração para salvar')
        onOpenChange(false)
        return
      }
      await update.mutateAsync({ id: arena.id, body })
      toast.success('Arena atualizada')
      onOpenChange(false)
    } catch (error) {
      // a manager who does not own the arena gets 403: the answer is shown
      // here, so the global modal would only say it twice
      if (isForbiddenError(error)) {
        hideForbidden()
        setSubmitError('Você não é o gestor desta arena.')
        return
      }
      setSubmitError(
        getApiErrorMessage(
          error,
          arena
            ? 'Não foi possível salvar a arena. Tente novamente.'
            : 'Não foi possível cadastrar a arena. Tente novamente.',
        ),
      )
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        aria-label={arena ? 'Editar arena' : 'Cadastrar arena'}
        className="flex min-h-0 flex-col gap-4"
      >
        <DialogBody>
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
                    placeholder="Ex.: Arena Praia"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="cidade"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cidade</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="off"
                    disabled={isPending}
                    placeholder="Ex.: Sobral, CE"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="endereco"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Endereço</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="off"
                    disabled={isPending}
                    placeholder="Rua, número e bairro"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {isAdmCreating ? (
            <FormField
              control={form.control}
              name="clienteId"
              render={({ field }) => (
                <FormItem>
                  <Label htmlFor="arena-manager-select">
                    Gestor responsável
                  </Label>
                  <ManagerCombobox
                    id="arena-manager-select"
                    value={field.value}
                    onChange={field.onChange}
                    managers={managers}
                    loading={managersQuery.isPending}
                    loadFailed={managersQuery.isError}
                    onRetry={() => void managersQuery.refetch()}
                    disabled={isPending}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : null}
          <FormField
            control={form.control}
            name="fotoUrl"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="image-upload-arena">Foto da arena</Label>
                <ImageUpload
                  context="arena"
                  label="Foto da arena"
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isPending}
                />
                <p className="text-muted-foreground text-xs">
                  Opcional: dá para salvar a arena sem foto e enviar depois.
                </p>
                <FormMessage />
              </FormItem>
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
            variant="brand"
            loading={isPending}
            loadingText={arena ? 'Salvando alterações…' : 'Cadastrando arena…'}
          >
            <Save />
            {arena ? 'Salvar alterações' : 'Cadastrar arena'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  )
}

// one dialog for both: the form is the same, only the submit differs
export function ArenaFormDialog({
  arena,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: ArenaFormDialogProps) {
  const editing = arena !== null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle className="text-tg-brand-text">
            {editing ? `Editar ${arena.nome}` : 'Cadastrar arena'}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? 'Só o que você alterar é enviado. O código da arena não muda.'
              : 'O código da arena é gerado ao salvar.'}
          </DialogDescription>
        </DialogHeader>
        <ArenaForm arena={arena} onOpenChange={onOpenChange} />
      </DialogContent>
    </Dialog>
  )
}
