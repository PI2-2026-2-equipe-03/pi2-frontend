import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Mail } from 'lucide-react'
import { useForm } from 'react-hook-form'
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { toast } from 'sonner'

import { PasswordInput } from '@/components/password-input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { getRememberMe } from '@/lib/auth/session'
import {
  INVALID_CREDENTIALS_MESSAGE,
  SESSION_EXPIRED_MESSAGE,
  SESSION_LOGGED_OUT_MESSAGE,
  SESSION_NOT_REMEMBERED_MESSAGE,
  toApiAuthError,
} from '@/lib/errors'
import { type SignInInput, signInSchema } from '@/lib/schemas/sign-in-schema'
import { AuthCard, authSubmitClasses } from '@/pages/auth/components/auth-card'
import { SessionCheckFallback } from '@/pages/auth/components/session-check-fallback'
import {
  getRequestedPath,
  homePathAfterSignIn,
  performSignIn,
} from '@/pages/auth/sign-in-flow'
import { useRedirectIfSignedIn } from '@/pages/auth/use-redirect-if-signed-in'
export function SignIn() {
  // already signed in: leave for the app before showing any form
  const checkingSession = useRedirectIfSignedIn()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const reason = searchParams.get('reason')
  const sessionExpired = reason === 'session-expired'
  const sessionLoggedOut = reason === 'logout'
  // third case: session expired but user didn't ask to be remembered.
  // preference stored in localStorage at login time (cookie is HttpOnly).
  const showNotRemembered = sessionExpired && !getRememberMe()

  // sign-up lands here with the e-mail when its automatic sign-in fails
  const location = useLocation()
  const stateEmail = (location.state as { email?: unknown } | null)?.email
  const initialEmail = typeof stateEmail === 'string' ? stateEmail : ''

  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: { email: initialEmail, password: '', rememberMe: true },
  })

  const signInMutation = useMutation({
    mutationFn: performSignIn,
  })

  async function onSubmit(data: SignInInput) {
    try {
      const request = signInMutation.mutateAsync(data)
      void toast.promise(request, {
        loading: 'Autenticando…',
        success: 'Login realizado com sucesso',
      })
      await request

      const requestedPath = getRequestedPath(location.state)

      navigate(requestedPath ?? (await homePathAfterSignIn()), {
        replace: true,
      })
    } catch (error) {
      const authError = toApiAuthError(error, INVALID_CREDENTIALS_MESSAGE)
      const field =
        authError.field === 'email' || authError.field === 'password'
          ? authError.field
          : 'root'
      form.setError(field, { message: authError.message })
    }
  }

  const isSubmitting = signInMutation.isPending

  if (checkingSession) return <SessionCheckFallback />

  return (
    <AuthCard>
      <div className="mb-6 space-y-1">
        <h1 className="text-tg-brand-text text-2xl font-bold">Entrar</h1>
        <p className="text-muted-foreground text-sm">
          Acesse sua conta e baixe os replays da arena.
        </p>
      </div>

      {sessionExpired || sessionLoggedOut || showNotRemembered ? (
        <p
          role="status"
          className="bg-muted text-foreground border-border mb-5 rounded-md border p-3 text-sm"
        >
          {showNotRemembered
            ? SESSION_NOT_REMEMBERED_MESSAGE
            : sessionLoggedOut
              ? SESSION_LOGGED_OUT_MESSAGE
              : SESSION_EXPIRED_MESSAGE}
        </p>
      ) : null}

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="space-y-5"
          aria-label="Formulário de login"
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

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>Senha</FormLabel>
                  <Link
                    to="/forgot-password"
                    className="text-primary focus-visible:ring-ring/70 min-h-touch-min dense:min-h-0 inline-flex items-center rounded-sm text-sm hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                  >
                    Esqueci minha senha
                  </Link>
                </div>
                <FormControl>
                  <PasswordInput
                    autoComplete="current-password"
                    placeholder="••••••••"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="rememberMe"
            render={({ field }) => (
              <label className="text-muted-foreground flex w-fit items-center gap-2 text-sm">
                <Checkbox
                  ref={field.ref}
                  checked={field.value}
                  onCheckedChange={(checked) =>
                    field.onChange(checked === true)
                  }
                  onBlur={field.onBlur}
                  className="data-[state=checked]:bg-tg-brand-blue data-[state=checked]:border-tg-brand-blue"
                />
                Lembrar de mim
              </label>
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
            loading={isSubmitting}
            className={authSubmitClasses}
          >
            {isSubmitting ? 'Entrando…' : 'Entrar'}
          </Button>

          <p className="text-muted-foreground text-center text-sm">
            Não possui uma conta?{' '}
            <Link
              to="/sign-up"
              state={location.state}
              className="text-primary focus-visible:ring-ring/70 touch-hitbox relative rounded-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Criar conta
            </Link>
          </p>
        </form>
      </Form>
    </AuthCard>
  )
}
