import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Loader2, Mail, MailCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { forgotPassword } from '@/lib/api/auth'
import { toApiAuthError } from '@/lib/errors'
import {
  type ForgotPasswordInput,
  forgotPasswordSchema,
} from '@/lib/schemas/forgot-password-schema'
import { AuthCard, authSubmitClasses } from '@/pages/auth/components/auth-card'

// the backend rate-limits the e-mail endpoint, so "Reenviar" waits a bit
const RESEND_COOLDOWN_MS = 30_000

export function ForgotPassword() {
  // e-mail the link went to; its presence swaps the form for the confirmation
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [resendAt, setResendAt] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [resendError, setResendError] = useState<string | null>(null)

  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: { email: '' },
  })

  const mutation = useMutation({
    mutationFn: (data: ForgotPasswordInput) =>
      forgotPassword({ email: data.email }),
  })

  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000))

  useEffect(() => {
    if (!resendAt) return
    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendAt])

  async function onSubmit(data: ForgotPasswordInput) {
    try {
      const request = mutation.mutateAsync(data)
      void toast.promise(request, {
        loading: 'Enviando…',
        success: 'Verifique seu e-mail',
      })
      await request
      setSentTo(data.email)
      setNow(Date.now())
      setResendAt(Date.now() + RESEND_COOLDOWN_MS)
    } catch (error) {
      const authError = toApiAuthError(
        error,
        'Não foi possível enviar o link de recuperação',
      )
      const field = authError.field === 'email' ? 'email' : 'root'
      form.setError(field, { message: authError.message })
    }
  }

  const isSubmitting = mutation.isPending

  async function resend() {
    if (!sentTo || isSubmitting || secondsLeft > 0) return
    setResendError(null)
    try {
      const request = mutation.mutateAsync({ email: sentTo })
      void toast.promise(request, {
        loading: 'Reenviando…',
        success: 'Link reenviado',
      })
      await request
      setNow(Date.now())
      setResendAt(Date.now() + RESEND_COOLDOWN_MS)
    } catch (error) {
      setResendError(
        toApiAuthError(error, 'Não foi possível reenviar o link').message,
      )
    }
  }

  if (sentTo) {
    return (
      <AuthCard>
        <div className="space-y-4 text-center">
          <MailCheck
            className="text-tg-brand-text mx-auto size-10"
            aria-hidden
          />
          <h1 className="text-tg-brand-text text-2xl font-bold">
            Verifique seu e-mail
          </h1>
          <p className="text-muted-foreground text-sm" role="status">
            Enviamos um link de recuperação para{' '}
            <strong className="text-foreground font-medium break-words">
              {sentTo}
            </strong>
            . Ele pode levar alguns minutos e, às vezes, cai no spam.
          </p>

          {resendError ? (
            <p role="alert" className="text-destructive text-sm">
              {resendError}
            </p>
          ) : null}

          <Button
            type="button"
            variant="brandOutline"
            disabled={isSubmitting || secondsLeft > 0}
            aria-busy={isSubmitting}
            onClick={() => void resend()}
            className={authSubmitClasses}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin md:size-5" />
                Reenviando…
              </>
            ) : secondsLeft > 0 ? (
              `Reenviar em ${secondsLeft}s`
            ) : (
              'Reenviar link'
            )}
          </Button>

          <Link
            to="/sign-in"
            className="text-primary min-h-touch-min dense:min-h-0 inline-flex items-center text-sm font-medium hover:underline"
          >
            Voltar ao login
          </Link>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard>
      <div className="mb-6 space-y-1">
        <h1 className="text-tg-brand-text text-2xl font-bold">
          Recuperar senha
        </h1>
        <p className="text-muted-foreground text-sm">
          Informe seu e-mail para receber o link de recuperação de senha.
        </p>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="space-y-5"
          aria-label="Formulário de recuperação de senha"
        >
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>E-mail</FormLabel>
                <div className="relative">
                  <Mail
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    aria-hidden
                  />
                  <FormControl>
                    <Input
                      type="email"
                      autoComplete="email"
                      placeholder="voce@arena.com"
                      className="pl-9"
                      {...field}
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {form.formState.errors.root?.message ? (
            <p role="alert" className="text-destructive text-sm">
              {form.formState.errors.root.message}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="brand"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className={authSubmitClasses}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin md:size-5" />
                Enviando…
              </>
            ) : (
              'Enviar link de recuperação'
            )}
          </Button>

          <p className="text-muted-foreground text-center text-sm">
            Lembrou sua senha?{' '}
            <Link
              to="/sign-in"
              className="text-primary focus-visible:ring-ring/50 touch-hitbox relative rounded-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Entrar
            </Link>
          </p>
        </form>
      </Form>
    </AuthCard>
  )
}
