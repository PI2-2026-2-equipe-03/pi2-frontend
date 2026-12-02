import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Save } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { ImageUpload } from '@/components/image-upload'
import { Button } from '@/components/ui/button'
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
import { useCreateArena, useUpdateArena } from '@/lib/api/queries'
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

// mounted only while the dialog is open (radix unmounts the content on close),
// so every opening starts from the arena as it is now and the photo preview of
// the previous one never leaks in
function ArenaForm({ arena, onOpenChange }: ArenaFormProps) {
  const initial = initialValues(arena)
  const create = useCreateArena()
  const update = useUpdateArena()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const isPending = create.isPending || update.isPending

  const form = useForm<ArenaInput>({
    resolver: zodResolver(arenaSchema),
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
        className="grid gap-4"
      >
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
          <Button type="submit" disabled={isPending} aria-busy={isPending}>
            {isPending ? <Loader2 className="animate-spin" /> : <Save />}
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
