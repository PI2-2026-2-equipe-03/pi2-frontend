import { zodResolver } from '@hookform/resolvers/zod'
import Axios from 'axios'
import { Loader2, Trash2 } from 'lucide-react'
import { useForm } from 'react-hook-form'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import type { DeleteReplayBody } from '@/lib/api/replays'
import { getApiErrorMessage, isForbiddenError } from '@/lib/errors'
import {
  type ReplayDeleteInput,
  replayDeleteSchema,
  toDeleteReplayBody,
} from '@/lib/schemas/replay-delete-schema'

type DeleteReplayDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  replayTitle: string
  onConfirm: (body: DeleteReplayBody) => Promise<void>
  isPending: boolean
  error: unknown
  // where focus goes when the dialog closes
  onCloseAutoFocus?: (event: Event) => void
}

const EMPTY_FORM: ReplayDeleteInput = { reason: '' }

// 404 from the DELETE means the replay is already gone: deleted by someone
// else, or the retention window expired while this screen was rendered
function isNotFoundError(error: unknown): boolean {
  return (
    Axios.isAxiosError(error) && error.response?.status === 404
  )
}

// exclusive to replay deletion: the reason field is required, goes to audit
// log, and the DELETE has a body (unusual). uses AlertDialog because it's a
// destructive action, but with a form field inside.
export function DeleteReplayDialog({
  open,
  onOpenChange,
  replayTitle,
  onConfirm,
  isPending,
  error,
  onCloseAutoFocus,
}: DeleteReplayDialogProps) {
  const form = useForm<ReplayDeleteInput>({
    resolver: zodResolver(replayDeleteSchema),
    // same mode as every other form here: the error appears when the submit is
    // tried. disabling the button on validity instead would leave a 2-char
    // reason with no explanation for why nothing happens
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: EMPTY_FORM,
  })

  function handleOpenChange(next: boolean) {
    onOpenChange(next)
    // the reason should not linger after closing
    if (!next) form.reset(EMPTY_FORM)
  }

  async function onSubmit(data: ReplayDeleteInput) {
    await onConfirm(toDeleteReplayBody(data))
  }

  // 403: the logged-in manager is not the court owner. 404: already deleted or
  // expired on the server while this list was rendered. both are expected
  // outcomes of the route, so each gets its own sentence.
  // a local validation error replaces it: showing the api failure next to a
  // zod message would read as if the server had rejected the reason
  const reasonError = form.formState.errors.reason
  const errorMessage = reasonError
    ? null
    : isForbiddenError(error)
      ? 'Você não é o gestor desta quadra'
      : isNotFoundError(error)
        ? 'Este replay já foi excluído ou expirou'
        : getApiErrorMessage(
            error,
            'Não foi possível excluir o replay. Tente novamente.',
          )

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-tg-brand-text">
            Excluir replay
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <span>
              Tem certeza que deseja excluir o replay de <strong>{replayTitle}</strong>?
              Esta ação é definitiva e será registrada em auditoria.
            </span>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            aria-label="Formulário de exclusão de replay"
          >
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      placeholder="Informe o motivo da exclusão"
                      autoComplete="off"
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {errorMessage ? (
              <p role="alert" className="text-destructive mt-2 text-sm">
                {errorMessage}
              </p>
            ) : null}

            <AlertDialogFooter className="mt-4">
              <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
              {/* Button em vez de AlertDialogAction: o Action do radix é um
                  DialogClose e fecha no clique antes de o form validar; o
                  submit nativo deixa o zod barrar o motivo curto */}
              <Button
                type="submit"
                variant="destructive"
                disabled={isPending}
                aria-busy={isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Excluindo…
                  </>
                ) : (
                  <>
                    <Trash2 className="size-4" />
                    Excluir
                  </>
                )}
              </Button>
            </AlertDialogFooter>
          </form>
        </Form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
